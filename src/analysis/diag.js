// Diagnostics tracer: when enabled, live mode logs detection internals —
// every onset with the signal/trigger that fired it, periodic signal levels,
// stable-note judgments, exercise decisions. Download the trace as JSON and
// inspect (or send it along with "it did X when I played Y") to see exactly
// what the detector saw.

const MAX_EVENTS = 8000;
const MAX_TRACE = 20000;

export const diag = {
  enabled: false,
  startedAt: 0,
  events: [],  // discrete: onsets, notes, exercise judgments
  trace: [],   // periodic signal/trigger samples

  begin(meta) {
    this.startedAt = Date.now();
    this.events = [{ t: 0, type: "session", ...meta }];
    this.trace = [];
  },

  log(type, data) {
    if (!this.enabled) return;
    if (this.events.length >= MAX_EVENTS) return;
    this.events.push({ t: +((Date.now() - this.startedAt) / 1000).toFixed(3), type, ...data });
  },

  sample(sig, trig) {
    if (!this.enabled) return;
    if (this.trace.length >= MAX_TRACE) return;
    this.trace.push([+((Date.now() - this.startedAt) / 1000).toFixed(2), +sig.toFixed(4), +trig.toFixed(4)]);
  },

  get hasData() {
    return this.events.length > 1 || this.trace.length > 0;
  },

  download() {
    const blob = new Blob(
      [JSON.stringify({ startedAt: new Date(this.startedAt).toISOString(), events: this.events, signalTrace: this.trace }, null, 1)],
      { type: "application/json" }
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `riyaz-trace-${new Date(this.startedAt).toISOString().replace(/[:.]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  },
};
