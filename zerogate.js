const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
let w = canvas.width = window.innerWidth;
let h = canvas.height = window.innerHeight;

let shapes = [];
for(let i=0; i<30; i++) {
    shapes.push({
        x: Math.random()*w, y: Math.random()*h,
        vx: (Math.random()-0.5)*10, vy: (Math.random()-0.5)*10,
        size: Math.random()*40 + 20,
        hue: Math.random()*360,
        rot: 0, vrot: (Math.random()-0.5)*0.2
    });
}

let isFrozen = false;

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playGlass() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
}

function loop() {
    ctx.clearRect(0, 0, w, h);
    
    shapes.forEach(s => {
        if(!isFrozen) {
            s.x += s.vx;
            s.y += s.vy;
            s.rot += s.vrot;
            if(s.x < 0 || s.x > w) s.vx *= -1;
            if(s.y < 0 || s.y > h) s.vy *= -1;
        }
        
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = `hsl(${s.hue}, 100%, 60%)`;
        ctx.fillRect(-s.size/2, -s.size/2, s.size, s.size);
        ctx.restore();
    });
    
    requestAnimationFrame(loop);
}
loop();

function interactStart(e) {
    e.preventDefault();
    isFrozen = true;
    document.body.classList.add('inverted');
}
function interactEnd(e) {
    if(isFrozen) playGlass();
    isFrozen = false;
    document.body.classList.remove('inverted');
    shapes.forEach(s => {
        s.vx = (Math.random()-0.5)*20;
        s.vy = (Math.random()-0.5)*20;
    });
}

canvas.addEventListener('touchstart', interactStart, {passive: false});
canvas.addEventListener('touchend', interactEnd);
canvas.addEventListener('mousedown', interactStart);
canvas.addEventListener('mouseup', interactEnd);
