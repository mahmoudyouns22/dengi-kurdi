// Dengê Kurdî: hands the microphone's samples to the page in blocks of 1024 (about 21 ms at 48 kHz).
class DengiTap extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(1024);
    this.fill = 0;
  }

  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      let i = 0;
      while (i < ch.length) {
        const k = Math.min(ch.length - i, this.block.length - this.fill);
        this.block.set(ch.subarray(i, i + k), this.fill);
        this.fill += k;
        i += k;
        if (this.fill === this.block.length) {
          this.port.postMessage(this.block, [this.block.buffer]);
          this.block = new Float32Array(1024);
          this.fill = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor("dengi-tap", DengiTap);
