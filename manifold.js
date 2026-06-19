const canvas = document.getElementById('manifold-canvas');
const ctx = canvas.getContext('2d');

let width, height;
const SPACING = 40;
let nodes = [];
let audioCtx = null;
const NOTES = [329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    initLattice();
}
window.addEventListener('resize', resize);

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSnap(index) {
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(NOTES[index % NOTES.length], audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
}

class Node {
    constructor(x, y, i, j) {
        this.baseX = x;
        this.baseY = y;
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.i = i;
        this.j = j;
        this.id = i * 100 + j;
        this.hue = (i * 10 + j * 10) % 360;
        this.snapped = false;
        this.snapTimer = 0;
    }

    update(mouseX, mouseY, isDown) {
        // Zeno-halting regeneration (healing)
        const dx = this.baseX - this.x;
        const dy = this.baseY - this.y;
        this.vx += dx * 0.02;
        this.vy += dy * 0.02;
        
        // Friction
        this.vx *= 0.9;
        this.vy *= 0.9;
        
        // Interaction (Fracture)
        if (mouseX !== null && mouseY !== null) {
            const mdx = this.x - mouseX;
            const mdy = this.y - mouseY;
            const dist = Math.hypot(mdx, mdy);
            
            if (dist < 80) {
                const force = (80 - dist) * 0.1;
                this.vx += (mdx / dist) * force;
                this.vy += (mdy / dist) * force;
                
                if (!this.snapped && dist < 40) {
                    this.snapped = true;
                    this.snapTimer = 60; // frames
                    playSnap(this.id);
                }
            }
        }
        
        if (this.snapped) {
            this.snapTimer--;
            if (this.snapTimer <= 0) {
                this.snapped = false;
            }
        }
        
        this.x += this.vx;
        this.y += this.vy;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.snapped ? 4 : 2, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${this.hue}, 100%, ${this.snapped ? 80 : 50}%, ${this.snapped ? 1 : 0.6})`;
        ctx.fill();
    }
}

function initLattice() {
    nodes = [];
    const cols = Math.ceil(width / SPACING) + 2;
    const rows = Math.ceil(height / SPACING) + 2;
    
    const offsetX = (width - (cols - 1) * SPACING) / 2;
    const offsetY = (height - (rows - 1) * SPACING) / 2;
    
    for (let i = 0; i < cols; i++) {
        let col = [];
        for (let j = 0; j < rows; j++) {
            col.push(new Node(offsetX + i * SPACING, offsetY + j * SPACING, i, j));
        }
        nodes.push(col);
    }
}

let mouseX = null;
let mouseY = null;
let isDown = false;

function handleMove(e) {
    if (e.touches) {
        mouseX = e.touches[0].clientX;
        mouseY = e.touches[0].clientY;
    } else {
        mouseX = e.clientX;
        mouseY = e.clientY;
    }
    initAudio();
}

function handleEnd() {
    mouseX = null;
    mouseY = null;
    isDown = false;
}

window.addEventListener('mousemove', handleMove);
window.addEventListener('touchmove', handleMove, { passive: false });
window.addEventListener('mousedown', (e) => { isDown = true; handleMove(e); });
window.addEventListener('touchstart', (e) => { isDown = true; handleMove(e); }, { passive: false });
window.addEventListener('mouseup', handleEnd);
window.addEventListener('touchend', handleEnd);
window.addEventListener('click', initAudio);

function draw() {
    ctx.fillStyle = 'rgba(5, 5, 16, 0.2)';
    ctx.fillRect(0, 0, width, height);
    
    const cols = nodes.length;
    if (cols === 0) return requestAnimationFrame(draw);
    const rows = nodes[0].length;
    
    // Draw Connections
    for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
            const n = nodes[i][j];
            n.update(mouseX, mouseY, isDown);
            
            if (n.snapped) continue; // Don't draw connections if snapped
            
            // Connect right
            if (i < cols - 1) {
                const right = nodes[i+1][j];
                if (!right.snapped) {
                    const dist = Math.hypot(n.x - right.x, n.y - right.y);
                    if (dist < SPACING * 1.5) {
                        ctx.beginPath();
                        ctx.moveTo(n.x, n.y);
                        ctx.lineTo(right.x, right.y);
                        ctx.strokeStyle = `hsla(${n.hue}, 100%, 60%, ${1 - (dist / (SPACING * 1.5))})`;
                        ctx.stroke();
                    }
                }
            }
            
            // Connect down
            if (j < rows - 1) {
                const down = nodes[i][j+1];
                if (!down.snapped) {
                    const dist = Math.hypot(n.x - down.x, n.y - down.y);
                    if (dist < SPACING * 1.5) {
                        ctx.beginPath();
                        ctx.moveTo(n.x, n.y);
                        ctx.lineTo(down.x, down.y);
                        ctx.strokeStyle = `hsla(${n.hue}, 100%, 60%, ${1 - (dist / (SPACING * 1.5))})`;
                        ctx.stroke();
                    }
                }
            }
        }
    }
    
    // Draw Nodes
    for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
            nodes[i][j].draw();
        }
    }
    
    requestAnimationFrame(draw);
}

resize();
draw();
