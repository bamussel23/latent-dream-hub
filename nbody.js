const canvas = document.getElementById('gravity-canvas');
const ctx = canvas.getContext('2d');

let width = window.innerWidth;
let height = window.innerHeight;
canvas.width = width;
canvas.height = height;

window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
});

// AudioContext for synth sounds
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();
const scale = [261.63, 293.66, 329.63, 392.00, 440.00]; // Pentatonic C

function playPluck() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sine';
    const freq = scale[Math.floor(Math.random() * scale.length)];
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 1);
}

// N-Body System
class Particle {
    constructor(x, y, isAttractor = false) {
        this.x = x;
        this.y = y;
        this.vx = isAttractor ? 0 : (Math.random() - 0.5) * 2;
        this.vy = isAttractor ? 0 : (Math.random() - 0.5) * 2;
        this.mass = isAttractor ? 500 : 1;
        this.isAttractor = isAttractor;
        this.color = isAttractor ? `hsl(${Math.random() * 360}, 100%, 70%)` : `hsl(${Math.random() * 360}, 80%, 60%)`;
        this.size = isAttractor ? 20 : 3;
        this.history = [];
    }
}

let particles = [];
const G = 0.5; // Gravitational constant
const numParticles = 140;

function initRing() {
    particles = [];
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.3;
    
    for (let i = 0; i < numParticles; i++) {
        const angle = (i / numParticles) * Math.PI * 2;
        // slight perturbation
        const r = radius + (Math.random() - 0.5) * 20;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        
        const p = new Particle(x, y);
        // Tangential velocity for orbit
        const speed = 2.5;
        p.vx = -Math.sin(angle) * speed;
        p.vy = Math.cos(angle) * speed;
        particles.push(p);
    }
}

initRing();

function update() {
    // Calculate forces (Verlet softened)
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const p1 = particles[i];
            const p2 = particles[j];
            
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const distSq = dx*dx + dy*dy;
            const dist = Math.sqrt(distSq);
            
            // Softening parameter to avoid infinite force
            const force = (G * p1.mass * p2.mass) / (distSq + 100); 
            
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            
            if (!p1.isAttractor) {
                p1.vx += fx / p1.mass;
                p1.vy += fy / p1.mass;
            }
            if (!p2.isAttractor) {
                p2.vx -= fx / p2.mass;
                p2.vy -= fy / p2.mass;
            }
        }
    }
    
    // Update positions and handle boundaries/damping
    particles.forEach(p => {
        if (!p.isAttractor) {
            p.x += p.vx;
            p.y += p.vy;
            
            // Keep history for trails
            p.history.push({x: p.x, y: p.y});
            if (p.history.length > 20) {
                p.history.shift();
            }
            
            // Boundary bounce for toddlers so they don't lose particles
            if (p.x < 0 || p.x > width) p.vx *= -0.8;
            if (p.y < 0 || p.y > height) p.vy *= -0.8;
            
            p.x = Math.max(0, Math.min(width, p.x));
            p.y = Math.max(0, Math.min(height, p.y));
            
            // Speed limit
            const speed = Math.sqrt(p.vx*p.vx + p.vy*p.vy);
            if (speed > 10) {
                p.vx = (p.vx / speed) * 10;
                p.vy = (p.vy / speed) * 10;
            }
        }
    });
}

function draw() {
    // Fade for motion blur
    ctx.fillStyle = 'rgba(10, 10, 26, 0.3)';
    ctx.fillRect(0, 0, width, height);
    
    ctx.globalCompositeOperation = 'lighter';
    
    particles.forEach(p => {
        if (!p.isAttractor) {
            // Draw trails
            ctx.beginPath();
            if (p.history.length > 0) {
                ctx.moveTo(p.history[0].x, p.history[0].y);
                for (let i = 1; i < p.history.length; i++) {
                    ctx.lineTo(p.history[i].x, p.history[i].y);
                }
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        }
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        if (p.isAttractor) {
            ctx.shadowBlur = 30;
            ctx.shadowColor = p.color;
        } else {
            ctx.shadowBlur = 5;
            ctx.shadowColor = p.color;
        }
        ctx.fill();
        ctx.shadowBlur = 0; // Reset
    });
    
    ctx.globalCompositeOperation = 'source-over';
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}
loop();

// Toddler Interaction: Add a giant attractor that grabs particles
canvas.addEventListener('touchstart', handleInteraction, {passive: false});
canvas.addEventListener('mousedown', handleInteraction);

function handleInteraction(e) {
    e.preventDefault();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    playPluck();
    
    let x, y;
    if (e.touches) {
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
    } else {
        x = e.clientX;
        y = e.clientY;
    }
    
    // Add attractor
    particles.push(new Particle(x, y, true));
    
    // Max attractors
    let attractors = particles.filter(p => p.isAttractor);
    if (attractors.length > 3) {
        // Remove oldest attractor
        let oldestIndex = particles.findIndex(p => p.isAttractor);
        if (oldestIndex !== -1) particles.splice(oldestIndex, 1);
    }
}
