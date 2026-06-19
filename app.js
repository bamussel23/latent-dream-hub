const SHAPES = [
    { name: 'triangle', clip: 'polygon(50% 0%, 0% 100%, 100% 100%)' },
    { name: 'square', clip: 'polygon(10% 10%, 90% 10%, 90% 90%, 10% 90%)' },
    { name: 'pentagon', clip: 'polygon(50% 0%, 100% 38%, 81% 100%, 19% 100%, 0% 38%)' },
    { name: 'hexagon', clip: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)' },
    { name: 'star', clip: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' }
];

const COLORS = [
    '#FF0055', // Hot Pink
    '#00FFCC', // Cyan
    '#CCFF00', // Lime
    '#9900FF', // Purple
    '#FF9900', // Orange
    '#0055FF'  // Bright Blue
];

const NOTES = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];

let audioCtx = null;
let currentShapeDiv = null;

const startBtn = document.getElementById('start-btn');
const startOverlay = document.getElementById('start-overlay');
const container = document.getElementById('shape-container');
const canvas = document.getElementById('fx-canvas');
const ctx = canvas.getContext('2d');

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSound(colorIndex) {
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    const freq = NOTES[colorIndex % NOTES.length];
    
    osc.type = Math.random() > 0.5 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.5);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 1.5);
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 15 + 5;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.size = Math.random() * 15 + 5;
        this.life = 1.0;
        this.decay = Math.random() * 0.02 + 0.015;
        this.gravity = 0.2;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.life -= this.decay;
        this.size *= 0.96;
    }
    
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

let particles = [];

function explode(x, y, color) {
    for (let i = 0; i < 40; i++) {
        particles.push(new Particle(x, y, color));
    }
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.update();
        p.draw(ctx);
        if (p.life <= 0 || p.size < 0.5) {
            particles.splice(i, 1);
        }
    }
    
    requestAnimationFrame(animateParticles);
}
animateParticles();

function spawnShape() {
    if (currentShapeDiv) {
        container.removeChild(currentShapeDiv);
    }
    
    const shapeDef = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const colorIndex = Math.floor(Math.random() * COLORS.length);
    const color = COLORS[colorIndex];
    
    const el = document.createElement('div');
    el.className = 'holo-shape spawning';
    el.style.backgroundColor = color;
    el.style.clipPath = shapeDef.clip;
    el.style.webkitClipPath = shapeDef.clip;
    
    const spinDur = Math.random() * 8 + 4;
    const reverse = Math.random() > 0.5 ? 'reverse' : 'normal';
    el.style.animationDuration = `${spinDur}s`;
    el.style.animationDirection = reverse;
    
    container.appendChild(el);
    currentShapeDiv = el;
    
    requestAnimationFrame(() => {
        el.classList.remove('spawning');
    });
    
    const handleTap = (e) => {
        e.preventDefault();
        
        if (el.classList.contains('popped')) return;
        el.classList.add('popped');
        
        playSound(colorIndex);
        
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        explode(centerX, centerY, color);
        
        setTimeout(spawnShape, 600);
    };
    
    el.addEventListener('touchstart', handleTap, { passive: false });
    el.addEventListener('mousedown', handleTap);
}

startBtn.addEventListener('click', () => {
    initAudio();
    startOverlay.classList.remove('active');
    setTimeout(spawnShape, 300);
});
