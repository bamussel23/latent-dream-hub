const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
let w = canvas.width = window.innerWidth;
let h = canvas.height = window.innerHeight;

let sigma = 10;
let rho = 28;
let beta = 8/3;
let dt = 0.01;

let points = [];

function addPoint(x, y) {
    // Map screen x,y to Lorenz coordinate space roughly
    let lx = (x - w/2) / 10;
    let ly = (y - h/2) / 10;
    let lz = 25;
    points.push({x: lx, y: ly, z: lz, history: [], color: `hsl(${Math.random()*360}, 100%, 60%)`});
    if(points.length > 10) points.shift(); // keep it clean
}

addPoint(w/2 + 10, h/2);

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playChime() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400 + Math.random()*400, audioCtx.currentTime);
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 1);
}

function loop() {
    ctx.fillStyle = 'rgba(0, 0, 10, 0.05)';
    ctx.fillRect(0, 0, w, h);
    
    ctx.globalCompositeOperation = 'lighter';
    points.forEach(p => {
        let dx = (sigma * (p.y - p.x)) * dt;
        let dy = (p.x * (rho - p.z) - p.y) * dt;
        let dz = (p.x * p.y - beta * p.z) * dt;
        
        p.x += dx;
        p.y += dy;
        p.z += dz;
        
        let screenX = w/2 + p.x * 12;
        let screenY = h/2 + p.y * 12;
        
        p.history.push({x: screenX, y: screenY});
        if(p.history.length > 50) p.history.shift();
        
        if(p.history.length > 1) {
            ctx.beginPath();
            ctx.moveTo(p.history[0].x, p.history[0].y);
            for(let i=1; i<p.history.length; i++) {
                ctx.lineTo(p.history[i].x, p.history[i].y);
            }
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 3;
            ctx.stroke();
            
            ctx.beginPath();
            ctx.arc(screenX, screenY, 5, 0, Math.PI*2);
            ctx.fillStyle = '#fff';
            ctx.shadowBlur = 10;
            ctx.shadowColor = p.color;
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    });
    ctx.globalCompositeOperation = 'source-over';
    
    requestAnimationFrame(loop);
}
loop();

function interact(e) {
    e.preventDefault();
    playChime();
    let cx = e.touches ? e.touches[0].clientX : e.clientX;
    let cy = e.touches ? e.touches[0].clientY : e.clientY;
    addPoint(cx, cy);
}
canvas.addEventListener('touchstart', interact, {passive: false});
canvas.addEventListener('mousedown', interact);
