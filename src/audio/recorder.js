// In-app recorder: captures raw Float32 PCM straight off the mic graph, so the
// analyzer gets lossless samples with no encode/decode round-trip.
//
// Capture runs in an AudioWorklet (real-time audio thread) — a ScriptProcessor
// on the main thread silently DROPS blocks whenever the UI janks, compressing
// the recorded timeline and making every interval score short. The worklet
// batches samples and posts them over; a ScriptProcessor remains only as a
// fallback for engines without AudioWorklet. Either way the recorder compares
// captured duration against the wall clock and reports the loss percentage.

const WORKLET_CODE = `
class RiyazCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Float32Array(4096);
    this.n = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      let i = 0;
      while (i < ch.length) {
        const take = Math.min(ch.length - i, this.buf.length - this.n);
        this.buf.set(ch.subarray(i, i + take), this.n);
        this.n += take;
        i += take;
        if (this.n === this.buf.length) {
          this.port.postMessage(this.buf);
          this.buf = new Float32Array(4096);
          this.n = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor("riyaz-capture", RiyazCapture);
`;

export class Recorder {
  /**
   * @param {AudioContext} ctx
   * @param {AudioNode} sourceNode mic source
   */
  static async create(ctx, sourceNode) {
    const rec = new Recorder(ctx);
    try {
      if (ctx.audioWorklet) {
        const url = URL.createObjectURL(new Blob([WORKLET_CODE], { type: "application/javascript" }));
        try {
          await ctx.audioWorklet.addModule(url);
        } finally {
          URL.revokeObjectURL(url);
        }
        const node = new AudioWorkletNode(ctx, "riyaz-capture", {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [1],
        });
        node.port.onmessage = (e) => rec.chunks.push(e.data);
        sourceNode.connect(node);
        rec.wire(node);
        rec.kind = "worklet";
        return rec;
      }
    } catch { /* fall through to ScriptProcessor */ }

    const sp = ctx.createScriptProcessor(4096, 1, 1);
    sp.onaudioprocess = (e) => rec.chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    sourceNode.connect(sp);
    rec.wire(sp);
    rec.kind = "script";
    return rec;
  }

  constructor(ctx) {
    this.ctx = ctx;
    this.chunks = [];
    this.startedWall = performance.now();
  }

  // A capture node only runs while pulled by the destination; the zero gain
  // keeps the mic inaudible.
  wire(node) {
    this.node = node;
    this.sink = this.ctx.createGain();
    this.sink.gain.value = 0;
    node.connect(this.sink).connect(this.ctx.destination);
  }

  get durationSec() {
    return this.chunks.reduce((a, c) => a + c.length, 0) / this.ctx.sampleRate;
  }

  stop() {
    const wallSec = (performance.now() - this.startedWall) / 1000;
    try { this.node.port?.close?.(); } catch { /* script path */ }
    this.node.disconnect();
    this.sink.disconnect();
    if (this.node.onaudioprocess) this.node.onaudioprocess = null;
    const total = this.chunks.reduce((a, c) => a + c.length, 0);
    const out = new Float32Array(total);
    let off = 0;
    for (const c of this.chunks) { out.set(c, off); off += c.length; }
    this.chunks = [];
    const recSec = total / this.ctx.sampleRate;
    const droppedPct = wallSec > 1 ? Math.max(0, ((wallSec - recSec) / wallSec) * 100) : 0;
    return { data: out, sr: this.ctx.sampleRate, recSec, wallSec, droppedPct, kind: this.kind };
  }
}
