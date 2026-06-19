const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
let w = canvas.width = window.innerWidth;
let h = canvas.height = window.innerHeight;

let time = 0;
let rings = [];
for(let i=0; i<15; i++) {
    rings.push({ r: i * 50 + 10, angle: i * 0.2, hue: i * 20 });
}

let speed = 1;

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playWarp() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.4);
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.4);
}

function loop() {
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(0, 0, w, h);
    
    ctx.translate(w/2, h/2);
    
    rings.forEach((ring, i) => {
        ring.r += speed * 2;
        ring.angle += 0.01 * (i%2==0?1:-1);
        if(ring.r > Math.max(w,h)) {
            ring.r = 10;
            ring.hue = (rings[(i+1)%rings.length].hue + 30) % 360;
        }
        
        ctx.save();
        ctx.rotate(ring.angle);
        ctx.beginPath();
        let sides = 6;
        for(let j=0; j<=sides; j++) {
            let a = (j/sides) * Math.PI * 2;
            let x = Math.cos(a) * ring.r;
            let y = Math.sin(a) * ring.r;
            if(j==0) ctx.moveTo(x,y);
            else ctx.lineTo(x,y);
        }
        ctx.strokeStyle = `hsl(${ring.hue}, 100%, 60%)`;
        ctx.lineWidth = 4 + ring.r/50;
        ctx.shadowBlur = 15;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.stroke();
        ctx.restore();
    });
    
    ctx.translate(-w/2, -h/2);
    time += 0.01;
    requestAnimationFrame(loop);
}
loop();

function interact(e) {
    e.preventDefault();
    playWarp();
    speed = speed > 0 ? -1.5 : 1.5;
    setTimeout(() => { speed = speed < 0 ? -0.5 : 1; }, 500);
}
canvas.addEventListener('touchstart', interact, {passive: false});
canvas.addEventListener('mousedown', interact);
