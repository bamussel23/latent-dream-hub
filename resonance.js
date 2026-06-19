const canvas = document.getElementById('resonance-canvas');
const ctx = canvas.getContext('2d', { alpha: false }); // Optimize for pure black background
let width, height;

// Audio Context
let audioCtx;
let analyser;
let isAudioInitialized = false;

// Swarm Configuration
const NUM_NODES = 300;
const nodes = [];
let targetPhase = null; // null = chaos, object = mandala target

// Scales for audio (Pentatonic for pleasant resonance)
const PENTATONIC_FREQUENCIES = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];

class Node {
    constructor(id) {
        this.id = id;
        this.x = Math.random() * window.innerWidth;
        this.y = Math.random() * window.innerHeight;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2;
        this.baseHue = Math.random() * 60 + 180; // Cyans and blues
        this.hue = this.baseHue;
        this.radius = Math.random() * 2 + 1;
        this.chaosX = this.x;
        this.chaosY = this.y;
    }

    update(audioDataArray) {
        if (!targetPhase) {
            // Chaos Phase
            this.x += this.vx;
            this.y += this.vy;
            
            // Bounce bounds
            if (this.x < 0 || this.x > width) this.vx *= -1;
            if (this.y < 0 || this.y > height) this.vy *= -1;
            
            this.chaosX = this.x;
            this.chaosY = this.y;
            this.hue = this.baseHue;
        } else {
            // Phase-Locked Mandala Phase
            // Get frequency data specific to this node's id
            const audioVal = audioDataArray ? (audioDataArray[this.id % audioDataArray.length] / 255) : 0;
            
            // Calculate target mandala position
            const angle = (this.id / NUM_NODES) * Math.PI * 2 * targetPhase.points;
            const radius = targetPhase.radius + (audioVal * 150); // React to audio
            
            const targetX = targetPhase.cx + Math.cos(angle) * radius;
            const targetY = targetPhase.cy + Math.sin(angle) * radius;
            
            // Lerp towards target based on phase strength
            const lerpSpeed = 0.1 * targetPhase.strength;
            this.x += (targetX - this.x) * lerpSpeed;
            this.y += (targetY - this.y) * lerpSpeed;
            
            // Color shift based on resonance
            this.hue = this.baseHue + (targetPhase.strength * 100) + (audioVal * 50);
            
            // Slowly decay targetPhase strength if audio is decaying
            targetPhase.strength *= 0.98;
            if (targetPhase.strength < 0.05) {
                targetPhase = null; // Break lock, return to chaos
                this.vx = (Math.random() - 0.5) * 4; // Burst out
                this.vy = (Math.random() - 0.5) * 4;
            }
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + (targetPhase ? targetPhase.strength * 2 : 0), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${this.hue}, 100%, 70%, ${targetPhase ? 0.8 : 0.4})`;
        ctx.fill();
        
        // Draw connection lines if phase-locked and close
        if (targetPhase && targetPhase.strength > 0.5) {
            const nextNode = nodes[(this.id + 1) % NUM_NODES];
            const dist = Math.hypot(this.x - nextNode.x, this.y - nextNode.y);
            if (dist < 100) {
                ctx.beginPath();
                ctx.moveTo(this.x, this.y);
                ctx.lineTo(nextNode.x, nextNode.y);
                ctx.strokeStyle = `hsla(${this.hue}, 100%, 60%, ${targetPhase.strength * 0.3})`;
                ctx.stroke();
            }
            
            // Render tiny entanglement identifier
            ctx.fillStyle = `hsla(0, 0%, 100%, ${targetPhase.strength})`;
            ctx.font = '8px monospace';
            ctx.fillText(this.id, this.x + 6, this.y - 6);
        }
    }
}

function initAudio() {
    if (isAudioInitialized) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    isAudioInitialized = true;
}

function playTuningFork(x, y) {
    if (!isAudioInitialized) initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    // Map Y axis to pitch
    const freqIndex = Math.floor((1 - (y / height)) * PENTATONIC_FREQUENCIES.length);
    const frequency = PENTATONIC_FREQUENCIES[Math.max(0, Math.min(freqIndex, PENTATONIC_FREQUENCIES.length - 1))];
    
    // Map X axis to mandala points (3 to 12)
    const points = Math.floor((x / width) * 9) + 3;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine'; // Pure tuning fork sound
    osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);

    // Envelope
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.5);

    osc.connect(gain);
    gain.connect(analyser);
    analyser.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 2.5);

    // Induce Phase-Locking in Swarm
    targetPhase = {
        cx: x,
        cy: y,
        points: points,
        radius: 100, // Base radius
        strength: 1.0 // Drops over time
    };
    
    // Hide instructions
    document.querySelector('.instructions').classList.add('fade-out');
}

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}

function init() {
    resize();
    window.addEventListener('resize', resize);
    
    for (let i = 0; i < NUM_NODES; i++) {
        nodes.push(new Node(i));
    }
    
    // Interaction
    window.addEventListener('pointerdown', (e) => {
        playTuningFork(e.clientX, e.clientY);
    });
    
    window.addEventListener('pointermove', (e) => {
        if (e.buttons > 0 && Math.random() > 0.8) {
            // Trigger rapid micro-bursts if dragging
             playTuningFork(e.clientX, e.clientY);
        }
    });

    animate();
}

const dataArray = new Uint8Array(128); // Matches analyser.frequencyBinCount if initialized

function animate() {
    // Solid black trail for pure contrast
    ctx.fillStyle = 'rgba(3, 3, 5, 0.2)';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'lighter'; // Additive blending for glow

    if (isAudioInitialized) {
        analyser.getByteFrequencyData(dataArray);
    }

    nodes.forEach(node => {
        node.update(isAudioInitialized ? dataArray : null);
        node.draw();
    });

    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(animate);
}

init();
