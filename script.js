const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

file.onchange = () => {
    if (!file.files.length) return;
    audio.src = URL.createObjectURL(file.files[0]);
}

let audioCtx;
let analyzer;
let data;

audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();
        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);
        analyzer.fftSize = 128;
        data = new Uint8Array(analyzer.frequencyBinCount);
        draw();
    }
    audioCtx.resume();
};
const space = canvas.cloneNode(false);
space.removeAttribute("id");
space.style.visibility = "hidden";
space.style.maxWidth = "100vw";
canvas.before(space);
Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "-1"
});

function resizeCanvas(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

const shockwaves = [];
let smoothRadius = 70;
let averageBass = 0;
let previousBass = 0;
let lastHit = -Infinity;
let lastFrame = 0;

function draw(){
    const now = performance.now();
    const elapsed = Math.min(100, now - lastFrame);
    lastFrame = now;
    analyzer.getByteFrequencyData(data);
    const activeData = data.filter(value => value >= 20);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const bass = data[0] / 255;
    const radius = Math.min(centerX, centerY) * (0.24 + bass * 0.17);
    smoothRadius += (radius - smoothRadius) * (1 - Math.exp(-elapsed / 75));
    const angleStep = (2*Math.PI) / Math.max(1, activeData.length);
    const rotation = now / 20;

    if (bass > 0.48 && bass > averageBass + 0.065 && bass > previousBass && now - lastHit > 220){
        shockwaves.push({start: now, radius: smoothRadius, hue: rotation});
        lastHit = now;
    }
    previousBass = bass;
    averageBass += (bass - averageBass) * (1 - Math.exp(-elapsed / 180));
    ctx.save();

    for (let i = 0; i < activeData.length; i++){
        const angle = i * angleStep;
        const normalized = activeData[i] / 255;
        const edge = Math.min(centerX / Math.abs(Math.cos(angle)), centerY / Math.abs(Math.sin(angle)));
        const spikeLength = (edge - smoothRadius) * Math.min(1.1, normalized ** 1.5 * 1.45);
        const outerRadius = smoothRadius + spikeLength;

        const x1 = centerX + Math.cos(angle) * smoothRadius;
        const x2 = centerX + Math.cos(angle) * outerRadius;
        const y1 = centerY + Math.sin(angle) * smoothRadius;
        const y2 = centerY + Math.sin(angle) * outerRadius;
        const hue = (i / activeData.length) * 360 + rotation;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
        ctx.lineWidth = 7 + normalized * 19;
        ctx.lineCap = "round";
        ctx.shadowBlur = 6 + normalized * 22;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.stroke();
    }

    ctx.restore();
    ctx.beginPath();
    ctx.arc(centerX, centerY, smoothRadius, 0, 2 * Math.PI);
    ctx.fillStyle = "#FCC01E";
    ctx.fill();

    ctx.save();
    const corner = Math.hypot(centerX, centerY);
    for (let i = shockwaves.length - 1; i >= 0; i--){
        const wave = shockwaves[i];
        const progress = (now - wave.start) / 850;
        if (progress >= 1){
            shockwaves.splice(i, 1);
            continue;
        }
        const distance = wave.radius + (corner - wave.radius) * (1 - (1 - progress) ** 2);
        ctx.beginPath();
        ctx.arc(centerX, centerY, distance, 0, 2 * Math.PI);
        ctx.globalAlpha = (1 - progress) ** 1.5;
        ctx.strokeStyle = `hsl(${wave.hue}, 100%, 85%)`;
        ctx.lineWidth = 2 + 8 * (1 - progress);
        ctx.shadowBlur = 24;
        ctx.shadowColor = `hsl(${wave.hue}, 100%, 60%)`;
        ctx.stroke();
    }
    ctx.restore();
    requestAnimationFrame(draw);
}
