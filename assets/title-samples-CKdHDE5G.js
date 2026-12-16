// Only the first phrase is needed. No output is connected to the speakers.
class TitleSamples extends AudioWorkletProcessor {
  constructor() {
    super()
    this.left = Math.round(sampleRate * 15)
    this.chunk = new Float32Array(2048)
    this.offset = 0
  }

  process(inputs) {
    const channel = inputs[0]?.[0]
    if (!channel) return true
    const n = Math.min(channel.length, this.left)
    for (let i = 0; i < n; i++) {
      this.chunk[this.offset++] = channel[i]
      this.left--
      if (this.offset === this.chunk.length || !this.left) {
        const block = this.chunk.subarray(0, this.offset)
        this.port.postMessage(block, [block.buffer])
        this.offset = 0
        if (!this.left) return false
        this.chunk = new Float32Array(2048)
      }
    }
    return true
  }
}

registerProcessor('title-samples', TitleSamples)
