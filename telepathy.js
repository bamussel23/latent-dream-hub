const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
let w = canvas.width = window.innerWidth;
let h = canvas.height = window.innerHeight;

let nodes = [];
for(let i=0; i<80; i++) {
    nodes.push({
        x: Math.random()*w, y: Math.random()*h,
        vx: (Math.random()-0.5)*2, vy: (Math.random()-0.5)*2,
        r: Math.random()*3 + 1
    });
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playLink() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600 + Math.random()*400, audioCtx.currentTime);
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
}

let pulseNode = null;

function loop() {
    ctx.clearRect(0, 0, w, h);
    
    nodes.forEach(n => {
        n.x += n.vx;
        n.y += n.vy;
        if(n.x < 0 || n.x > w) n.vx *= -1;
        if(n.y < 0 || n.y > h) n.vy *= -1;
    });
    
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    
    for(let i=0; i<nodes.length; i++) {
        for(let j=i+1; j<nodes.length; j++) {
            let dx = nodes[i].x - nodes[j].x;
            let dy = nodes[i].y - nodes[j].y;
            let dist = Math.sqrt(dx*dx + dy*dy);
            if(dist < 120) {
                ctx.beginPath();
                ctx.moveTo(nodes[i].x, nodes[i].y);
                ctx.lineTo(nodes[j].x, nodes[j].y);
                ctx.stroke();
            }
        }
    }
    
    if(pulseNode) {
        ctx.strokeStyle = 'rgba(88, 166, 255, 0.8)';
        ctx.lineWidth = 2;
        nodes.forEach(n => {
            let dx = pulseNode.x - n.x;
            let dy = pulseNode.y - n.y;
            if(Math.sqrt(dx*dx + dy*dy) < 250) {
                ctx.beginPath();
                ctx.moveTo(pulseNode.x, pulseNode.y);
                ctx.lineTo(n.x, n.y);
                ctx.stroke();
            }
        });
        pulseNode.r += 1;
        ctx.beginPath();
        ctx.arc(pulseNode.x, pulseNode.y, pulseNode.r, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(88, 166, 255, 0.5)';
        ctx.fill();
        if(pulseNode.r > 150) pulseNode = null;
    }
    
    ctx.fillStyle = '#fff';
    nodes.forEach(n => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI*2);
        ctx.fill();
    });
    
    requestAnimationFrame(loop);
}
loop();

function interact(e) {
    e.preventDefault();
    playLink();
    let cx = e.touches ? e.touches[0].clientX : e.clientX;
    let cy = e.touches ? e.touches[0].clientY : e.clientY;
    pulseNode = {x: cx, y: cy, r: 0};
    nodes.push({x: cx, y: cy, vx: (Math.random()-0.5)*5, vy: (Math.random()-0.5)*5, r: 4});
    if(nodes.length > 120) nodes.shift();
}
canvas.addEventListener('touchstart', interact, {passive: false});
canvas.addEventListener('mousedown', interact);
