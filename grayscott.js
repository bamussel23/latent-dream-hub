const canvas = document.getElementById('grayscott-canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

let width = window.innerWidth;
let height = window.innerHeight;
canvas.width = width;
canvas.height = height;

// AudioContext for synth sounds
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();

function playGrowSound() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200 + Math.random() * 400, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800 + Math.random() * 400, audioCtx.currentTime + 0.5);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.1, audioCtx.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
}

// Low-res grid for performance
const size = 128;
let u = new Float32Array(size * size);
let v = new Float32Array(size * size);
let nextU = new Float32Array(size * size);
let nextV = new Float32Array(size * size);

// Mitosis parameters
const dA = 1.0;
const dB = 0.5;
const feed = 0.0367;
const k = 0.0649;
const dt = 1.0;

for (let i = 0; i < size * size; i++) {
    u[i] = 1.0;
    v[i] = 0.0;
}

function addSeed(x, y, radius) {
    for (let i = -radius; i < radius; i++) {
        for (let j = -radius; j < radius; j++) {
            let cx = x + i;
            let cy = y + j;
            if (cx >= 0 && cx < size && cy >= 0 && cy < size) {
                if (i * i + j * j < radius * radius) {
                    v[cx + cy * size] = 1.0;
                }
            }
        }
    }
}

// Initial central seed
addSeed(Math.floor(size / 2), Math.floor(size / 2), 5);

let hueBase = 200;

function laplace(arr, x, y) {
    let sum = 0;
    let idx = x + y * size;
    sum += arr[idx] * -1;
    
    let left = x > 0 ? arr[idx - 1] : arr[idx];
    let right = x < size - 1 ? arr[idx + 1] : arr[idx];
    let top = y > 0 ? arr[idx - size] : arr[idx];
    let bottom = y < size - 1 ? arr[idx + size] : arr[idx];
    
    let topleft = (x > 0 && y > 0) ? arr[idx - 1 - size] : arr[idx];
    let topright = (x < size - 1 && y > 0) ? arr[idx + 1 - size] : arr[idx];
    let bottomleft = (x > 0 && y < size - 1) ? arr[idx - 1 + size] : arr[idx];
    let bottomright = (x < size - 1 && y < size - 1) ? arr[idx + 1 + size] : arr[idx];

    sum += left * 0.2 + right * 0.2 + top * 0.2 + bottom * 0.2;
    sum += topleft * 0.05 + topright * 0.05 + bottomleft * 0.05 + bottomright * 0.05;
    return sum;
}

function hslToRgb(h, s, l) {
    let r, g, b;
    if (s === 0) r = g = b = l;
    else {
        const hue2rgb = (p, q, t) => {
            if(t < 0) t += 1;
            if(t > 1) t -= 1;
            if(t < 1/6) return p + (q - p) * 6 * t;
            if(t < 1/2) return q;
            if(t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1/3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1/3);
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

const offCanvas = document.createElement('canvas');
offCanvas.width = size;
offCanvas.height = size;
const offCtx = offCanvas.getContext('2d');
let imgData = offCtx.createImageData(size, size);

function update() {
    for (let x = 0; x < size; x++) {
        for (let y = 0; y < size; y++) {
            let idx = x + y * size;
            let a = u[idx];
            let b = v[idx];
            
            let nextA = a + (dA * laplace(u, x, y) - a * b * b + feed * (1 - a)) * dt;
            let nextB = b + (dB * laplace(v, x, y) + a * b * b - (k + feed) * b) * dt;
            
            nextU[idx] = Math.max(0, Math.min(1, nextA));
            nextV[idx] = Math.max(0, Math.min(1, nextB));
        }
    }
    
    // Swap
    let tempU = u; u = nextU; nextU = tempU;
    let tempV = v; v = nextV; nextV = tempV;
}

function draw() {
    hueBase += 0.1;
    if (hueBase > 360) hueBase = 0;
    
    for (let i = 0; i < size * size; i++) {
        let val = v[i];
        let px = i * 4;
        if (val > 0.1) {
            let c = hslToRgb((hueBase + val * 100) / 360, 1.0, 0.5 + val * 0.5);
            imgData.data[px + 0] = c[0];
            imgData.data[px + 1] = c[1];
            imgData.data[px + 2] = c[2];
            imgData.data[px + 3] = 255;
        } else {
            imgData.data[px + 0] = 10;
            imgData.data[px + 1] = 10;
            imgData.data[px + 2] = 26;
            imgData.data[px + 3] = 255;
        }
    }
    offCtx.putImageData(imgData, 0, 0);
    
    // Scale up to screen with crisp edges but smooth glow
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(offCanvas, 0, 0, width, height);
}

function loop() {
    // Multi-step for speed
    for(let i=0; i<8; i++) update();
    draw();
    requestAnimationFrame(loop);
}
loop();

window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
});

// Toddler interaction
canvas.addEventListener('touchstart', handleInteraction, {passive: false});
canvas.addEventListener('mousedown', handleInteraction);
canvas.addEventListener('touchmove', handleInteraction, {passive: false});
canvas.addEventListener('mousemove', e => {
    if(e.buttons > 0) handleInteraction(e);
});

function handleInteraction(e) {
    e.preventDefault();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    let px, py;
    if (e.touches) {
        px = e.touches[0].clientX;
        py = e.touches[0].clientY;
    } else {
        px = e.clientX;
        py = e.clientY;
    }
    
    let gridX = Math.floor((px / width) * size);
    let gridY = Math.floor((py / height) * size);
    
    addSeed(gridX, gridY, 3);
    
    // Play sound occasionally
    if (Math.random() > 0.8) {
        playGrowSound();
    }
}
