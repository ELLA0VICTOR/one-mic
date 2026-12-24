// Runs beside the page: turns microphone sound into small 16 kHz pieces.
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.step = sampleRate / 16000; this.pos = 0; this.sum = 0; this.n = 0; this.out = new Int16Array(1600); this.k = 0; this.peak = 0; }
  process(inputs) {
    const d = inputs[0] && inputs[0][0];
    if (d) for (let i = 0; i < d.length; i++) {
      const v = d[i], a = Math.abs(v); if (a > this.peak) this.peak = a; this.sum += v; this.n++; this.pos++;
      if (this.pos >= this.step) {
        this.pos -= this.step; this.out[this.k++] = Math.max(-1, Math.min(1, this.sum / this.n)) * 32767; this.sum = 0; this.n = 0;
        if (this.k === 1600) { const b = this.out.buffer; this.port.postMessage([b, this.peak], [b]); this.out = new Int16Array(1600); this.k = 0; this.peak = 0; }
      }
    }
    return true;
  }
}
registerProcessor('mic', Mic);
