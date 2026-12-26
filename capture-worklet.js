// Collects microphone samples and posts them 1024 at a time.
// Input 0 is the raw signal, input 1 the same signal after the low-pass filters.
// Both are cut at the same sample, so the two chunks always cover the same time.
// t is the context time of the LAST sample in the chunk. currentFrame marks the START of
// the 128-sample block being processed.
const CHUNK = 1024;

class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.raw = new Float32Array(CHUNK);
    this.low = new Float32Array(CHUNK);
    this.n = 0;
  }
  process(inputs) {
    const a = inputs[0] && inputs[0][0];
    const b = inputs[1] && inputs[1][0];
    const len = (a && a.length) || (b && b.length) || 128;
    let from = 0;
    while (from < len) {
      const take = Math.min(len - from, CHUNK - this.n);
      if (a) this.raw.set(a.subarray(from, from + take), this.n);
      else this.raw.fill(0, this.n, this.n + take);
      if (b) this.low.set(b.subarray(from, from + take), this.n);
      else this.low.fill(0, this.n, this.n + take);
      this.n += take;
      from += take;
      if (this.n === CHUNK) {
        const t = (currentFrame + from - 1) / sampleRate;
        this.port.postMessage({ t, raw: this.raw, low: this.low }, [this.raw.buffer, this.low.buffer]);
        this.raw = new Float32Array(CHUNK);
        this.low = new Float32Array(CHUNK);
        this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor('capture', Capture);
