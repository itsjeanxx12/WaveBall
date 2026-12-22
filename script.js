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

function draw(){
    analyzer.getByteFrequencyData(data);
    const activeData = data.filter(value => value >= 20);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 70;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = "#FCC01E";
    ctx.fill();
    const angleStep = (2*Math.PI) / activeData.length;

    for (let i = 0; i < activeData.length; i++){
        const angle = i * angleStep;
        const spikeLength = activeData[i] / 2;
        const outerRadius = radius + spikeLength;

        const x1 = centerX + Math.cos(angle) * radius;
        const x2 = centerX + Math.cos(angle) * outerRadius;
        const y1 = centerY + Math.sin(angle) * radius;
        const y2 = centerY + Math.sin(angle) * outerRadius;
        const hue = (i / activeData.length) * 360;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.stroke();
    }

    requestAnimationFrame(draw);
}