class ChunkRecorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = [];
    this.count = 0;
    this.chunkStart = 0;
    this.frame = 0;
    this.size = sampleRate * 10;
    this.port.onmessage = event => {
      if (event.data === 'flush') {
        this.flush();
        this.port.postMessage({ type: 'flushed' });
      }
    };
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;

    for (let i = 0; i < input.length; i++) {
      if (this.count === 0) this.chunkStart = this.frame;
      this.buf.push(input[i]);
      this.count++;
      this.frame++;
      if (this.count >= this.size) this.flush();
    }
    return true;
  }

  flush() {
    if (!this.count) return;
    const audio = new Float32Array(this.buf);
    this.port.postMessage({ type: 'chunk', audio, startTime: this.chunkStart / sampleRate }, [audio.buffer]);
    this.buf = [];
    this.count = 0;
  }
}

registerProcessor('chunk-recorder', ChunkRecorder);
