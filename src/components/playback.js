// Playback engine for the analysis screen: plays a slice of the analyzed clip
// and streams the current clip-time to subscribers on every animation frame.
// Subscribers update the DOM imperatively (playhead lines, the live-swara HUD),
// so the heavy chart components never re-render during playback.

let ctx = null;
let src = null;
let raf = 0;
let state = null; // { t0 (clip time at slice start), dur, ctxStart }
const listeners = new Set();

function notify(t) {
  for (const fn of listeners) {
    try { fn(t, state); } catch { /* listener errors never kill playback */ }
  }
}

/** fn(clipTime|null, state) — null means playback ended/stopped. */
export function subscribePlayback(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function stopPlayback() {
  try { src?.stop(); } catch { /* already stopped */ }
  src = null;
  cancelAnimationFrame(raf);
  state = null;
  notify(null);
}

export function playSlice(audio, t, before = 0.8, after = 1.7) {
  if (!audio?.data?.length) return;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume?.();
    try { src?.stop(); } catch { /* restart */ }
    cancelAnimationFrame(raf);

    const { data, sr } = audio;
    const i0 = Math.max(0, Math.floor((t - before) * sr));
    const i1 = Math.min(data.length, Math.floor((t + after) * sr));
    if (i1 <= i0) return;
    const buf = ctx.createBuffer(1, i1 - i0, sr);
    buf.getChannelData(0).set(data.subarray(i0, i1));

    const s = ctx.createBufferSource();
    s.buffer = buf;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    const dur = (i1 - i0) / sr;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(1, now + 0.02);
    g.gain.setValueAtTime(1, now + dur - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(g).connect(ctx.destination);
    s.start();
    src = s;
    state = { t0: i0 / sr, dur, ctxStart: now };

    const tick = () => {
      if (!state) return;
      const el = ctx.currentTime - state.ctxStart;
      if (el >= state.dur) { stopPlayback(); return; }
      notify(state.t0 + el);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    s.onended = () => { if (src === s) stopPlayback(); };
  } catch { /* audio unavailable (SSR, blocked autoplay) */ }
}
