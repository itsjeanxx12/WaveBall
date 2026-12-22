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

ctx.fillRect(0,0,50,100);

function draw(){
    analyzer.getByteFrequencyData(data);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const barWidth = canvas.width / data.length;

    for (let i = 0; i < data.length; i++) {
        const height = data[i];
        ctx.fillRect(
            i * barWidth,
            canvas.height - height,
            barWidth - 1,
            height
        );
    }
    requestAnimationFrame(draw);
}
