const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
let w = canvas.width = window.innerWidth;
let h = canvas.height = window.innerHeight;

let particles = [];
let touchX = -1000, touchY = -1000, isTouching = false;

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSplash() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100 + Math.random()*50, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(10, audioCtx.currentTime + 0.3);
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    
    let filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1000;
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
}

for(let i=0; i<300; i++) {
    particles.push({
        x: Math.random() * w, y: Math.random() * h,
        vx: 0, vy: Math.random() * 5 + 2,
        r: Math.random() * 4 + 2,
        color: `hsl(${200 + Math.random()*60}, 100%, 70%)`
    });
}

function loop() {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, 0, w, h);
    
    ctx.globalCompositeOperation = 'lighter';
    particles.forEach(p => {
        p.vy += 0.1; // gravity
        p.x += p.vx;
        p.y += p.vy;
        
        p.vx *= 0.98; // friction
        
        if(isTouching) {
            let dx = p.x - touchX;
            let dy = p.y - touchY;
            let dist = Math.sqrt(dx*dx + dy*dy);
            if(dist < 100) {
                p.vx += (dx / dist) * 2;
                p.vy += (dy / dist) * 2;
            }
        }
        
        if(p.y > h + 10) {
            p.y = -10;
            p.x = Math.random() * w;
            p.vy = Math.random() * 5 + 2;
            p.vx = 0;
        }
        if(p.x < 0) p.x += w;
        if(p.x > w) p.x -= w;
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.shadowBlur = 0;
    });
    ctx.globalCompositeOperation = 'source-over';
    
    if(isTouching) {
        ctx.beginPath();
        ctx.arc(touchX, touchY, 80, 0, Math.PI*2);
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 5;
        ctx.stroke();
    }
    
    requestAnimationFrame(loop);
}
loop();

function interactStart(e) {
    e.preventDefault();
    isTouching = true;
    playSplash();
    updateTouch(e);
}
function interactMove(e) {
    if(isTouching) updateTouch(e);
}
function interactEnd() {
    isTouching = false;
}
function updateTouch(e) {
    touchX = e.touches ? e.touches[0].clientX : e.clientX;
    touchY = e.touches ? e.touches[0].clientY : e.clientY;
}
canvas.addEventListener('touchstart', interactStart, {passive: false});
canvas.addEventListener('touchmove', interactMove, {passive: false});
canvas.addEventListener('touchend', interactEnd);
canvas.addEventListener('mousedown', interactStart);
canvas.addEventListener('mousemove', interactMove);
canvas.addEventListener('mouseup', interactEnd);
