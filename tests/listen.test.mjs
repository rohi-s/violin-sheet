// "Hear it, play it": pitch detection on violin-like tones, the note follower,
// grading, and the hub's live mic link (phone → hub → computer).
import http from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { detectPitch } from "../src/audio/pitch.js";
import { NoteFollower, gradeNote, gradeSequence, hzToMidi, floorFrom, tuneWord, collapse } from "../src/sheet/lib/pitchCheck.js";
import { createHub } from "../server/hub.mjs";

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!cond) failures++;
};
const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

// ---------- detector on a bowed-string-like tone (what the tracker feeds it) ----------
function violinFrame(hz, sr, n, phase0 = 0, noise = 0.01) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr + phase0;
    let v = 0;
    for (let h = 1; h <= 12; h++) v += Math.sin(2 * Math.PI * hz * h * t) / h ** 1.1 * (h === 1 ? 0.7 : 1);
    out[i] = v * 0.12 + (Math.random() * 2 - 1) * noise;
  }
  return out;
}
{
  const sr = 48000;
  for (const m of [55, 62, 64, 69, 76, 83, 88]) {
    const r = detectPitch(violinFrame(midiHz(m), sr, 2048, 0.0123), sr, { fMin: 160, fMax: 2100, clarityThreshold: 0.8, rmsGate: 0.002, decimate: 2 });
    const cents = r ? Math.round((hzToMidi(r.freq) - m) * 100) : null;
    check(`detector: MIDI ${m} within ±8¢`, r && Math.abs(cents) <= 8, `(${cents}¢, clarity ${r?.clarity.toFixed(2)})`);
  }
  const silent = detectPitch(new Float32Array(2048).map(() => (Math.random() * 2 - 1) * 0.001), sr, { rmsGate: 0.002, decimate: 2 });
  check("detector: room noise is unvoiced", silent === null);
}

// ---------- follower ----------
const frames = (spec, t0 = 0) => {
  // spec: [[ms, hzFn|0, lv]] — each segment emits 40 ms frames
  const out = [];
  let t = t0;
  for (const [ms, hz, lv = 0.08] of spec) {
    for (let k = 0; k < ms / 40; k++) {
      const h = typeof hz === "function" ? hz(t) : hz;
      out.push({ t, hz: h, c: h ? 0.95 : 0, lv: h ? lv : 0.002 });
      t += 40;
    }
  }
  return out;
};
const vib = (hz, cents = 25, rate = 5.5) => (t) => hz * 2 ** ((cents * Math.sin(2 * Math.PI * rate * t / 1000)) / 1200);
{
  const f = new NoteFollower();
  for (const fr of frames([[200, 0], [600, vib(midiHz(62))]])) f.push(fr);
  const st = f.steady(450);
  check("follower: steady D4 with ±25¢ vibrato after 600 ms", st && Math.abs(st.midi - 62) < 0.1, st ? st.midi.toFixed(2) : "null");
  const f2 = new NoteFollower();
  for (const fr of frames([[300, midiHz(62)]])) f2.push(fr);
  check("follower: 300 ms is not a 450 ms hold yet", f2.steady(450) === null && f2.holdProgress(450) > 0.6);
}
{
  const f = new NoteFollower();
  const fr = frames([[400, midiHz(62)]]);
  fr[5] = { ...fr[5], hz: midiHz(74) }; // one octave blip
  for (const x of fr) f.push(x);
  for (const x of frames([[200, 0]], 400)) f.push(x);
  const notes = f.finish();
  check("follower: a single octave blip doesn't split a note", notes.length === 1 && Math.round(notes[0].midi) === 62, JSON.stringify(notes.map((n) => n.midi.toFixed(1))));
}
{
  const f = new NoteFollower();
  const glide = (t) => midiHz(62 + Math.min(1, Math.max(0, (t - 500) / 120)) * 2);
  for (const x of frames([[500, midiHz(62)], [120, glide], [500, midiHz(64)], [200, 0], [400, midiHz(66)], [300, 0]])) f.push(x);
  const notes = f.finish().map((n) => Math.round(n.midi));
  check("follower: D E (with a slide) F♯ → three notes", JSON.stringify(notes) === "[62,64,66]", JSON.stringify(notes));
}
{
  const f = new NoteFollower({ floor: 0.03 });
  for (const x of frames([[800, midiHz(62), 0.01]])) f.push(x);
  check("follower: drone below the floor isn't a note", f.finish().length === 0);
  check("floorFrom: quiet room → minimum", floorFrom([0.001, 0.002, 0.001]) === 0.006);
  check("floorFrom: drone in the room raises it", Math.abs(floorFrom([0.008, 0.009, 0.01]) - 0.0225) < 1e-9);
}
{
  const f = new NoteFollower();
  for (const x of frames([[500, midiHz(62)]])) f.push(x);
  f.reset();
  for (const x of frames([[500, midiHz(62)]], 500)) f.push(x);
  check("follower: a note still ringing from before reset is ignored", f.steady(450) === null);
  for (const x of frames([[120, 0], [500, midiHz(64)]], 1000)) f.push(x);
  check("follower: …the next one counts", Math.round(f.steady(450)?.midi) === 64);
}

// ---------- grading ----------
{
  let g = gradeNote(64, 64.1);
  check("gradeNote: right note, +10¢", g.ok && g.cents === 10 && tuneWord(g.cents) === "in tune");
  g = gradeNote(64, 76.2, "any");
  check("gradeNote: any octave", g.ok && g.octaveOff && g.cents === 20 && tuneWord(g.cents) === "a little sharp");
  g = gradeNote(64, 76, "exact");
  check("gradeNote: exact octave required", !g.ok && g.octaveOff);
  g = gradeNote(64, 63.3, "exact");
  check("gradeNote: komal instead of shuddh", !g.ok && g.semis === -1 && g.heard === 63);
  g = gradeNote(62, 72.9, "any");
  check("gradeNote: folds to the nearest direction", !g.ok && g.semis === -1);
  check("collapse repeats", JSON.stringify(collapse([1, 1, 2, 1]).map((x) => x.from)) === "[[0,1],[2],[3]]");
}
{
  const n = (...ms) => ms.map((midi) => ({ midi }));
  let r = gradeSequence([62, 64, 66], n(62.1, 63.9, 66));
  check("gradeSequence: all right", r.ok && r.right === 3 && r.perTarget[1].cents === -10);
  r = gradeSequence([62, 64, 66, 67], n(62, 66, 67));
  check("gradeSequence: a missed note doesn't shift the rest", !r.ok && r.right === 3 && r.perTarget[1].ok === false && r.perTarget[2].ok && r.perTarget[3].ok);
  r = gradeSequence([62, 64, 66], n(62, 63, 64, 66));
  check("gradeSequence: an extra note is counted", !r.ok && r.right === 3 && r.extra === 1);
  r = gradeSequence([62, 62, 64], n(62, 64));
  check("gradeSequence: repeated target notes collapse", r.ok && r.perTarget.length === 3 && r.perTarget.every((x) => x.ok));
  r = gradeSequence([62, 66], n(67, 71), { interval: true });
  check("gradeSequence: interval mode compares the shape", r.ok);
  r = gradeSequence([62, 66], n(67, 70), { interval: true });
  check("gradeSequence: interval mode catches a wrong interval", !r.ok);
  r = gradeSequence([62, 64], n(74.2, 76), { octave: "any" });
  check("gradeSequence: any octave", r.ok);
  r = gradeSequence([62, 64], []);
  check("gradeSequence: nothing heard", !r.ok && r.right === 0 && r.perTarget.every((x) => !x.ok));
}

// ---------- hub live link ----------
{
  const dir = mkdtempSync(join(tmpdir(), "vs-live-"));
  const hub = createHub({ dir });
  const server = http.createServer((req, res) => hub.handle(req, res));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/api/hub`;
  try {
    const ctl = new AbortController();
    const res = await fetch(`${base}/live/listen?dev=laptop-1&name=computer`, { signal: ctl.signal });
    check("live: listen is an event stream", res.ok && res.headers.get("content-type") === "text/event-stream");
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    const events = [];
    const pump = (async () => {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let k;
          while ((k = buf.indexOf("\n\n")) >= 0) {
            const chunk = buf.slice(0, k);
            buf = buf.slice(k + 2);
            const ev = /event: (\w+)/.exec(chunk)?.[1];
            const data = /data: (.*)/.exec(chunk)?.[1];
            if (ev && data) events.push([ev, JSON.parse(data)]);
          }
        }
      } catch { /* aborted */ }
    })();
    const wait = async (pred, ms = 2000) => { const end = Date.now() + ms; while (Date.now() < end) { if (pred()) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };
    check("live: hello on connect", await wait(() => events.some(([e]) => e === "hello")));

    const st = await (await fetch(`${base}/live/state`)).json();
    check("live: state lists the listener", st.listeners.length === 1 && st.listeners[0].name === "computer" && st.listeners[0].dev === "laptop-1");

    const mic = { sid: "phone-1-a", dev: "phone-1", name: "phone" };
    const post = (body) => fetch(`${base}/live/frames`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
    const r1 = await post({ mic, f: [[1000, 293.7, 0.95, 0.08], [1040, 293.6, 0.94, 0.08], [1080, "bad", 1, 1]] });
    check("live: phone learns who's listening", r1.ok && r1.listeners.length === 1 && r1.listeners[0].name === "computer");
    check("live: mic-on then frames reach the listener", await wait(() => events.some(([e, d]) => e === "f" && d.sid === "phone-1-a" && d.dev === "phone-1" && d.f.length === 2)));
    check("live: mic announced", events.some(([e, d]) => e === "mic" && d.on && d.name === "phone"));
    const bad = await fetch(`${base}/live/frames`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ f: [] }) });
    check("live: frames need a mic id", bad.status === 400);
    await fetch(`${base}/live/mic`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mic, on: false }) });
    check("live: mic-off reaches the listener", await wait(() => events.some(([e, d]) => e === "mic" && d.on === false)));
    ctl.abort();
    await pump;
    let left = -1;
    for (let k = 0; k < 50 && left !== 0; k++) {
      left = (await (await fetch(`${base}/live/state`)).json()).listeners.length;
      if (left) await new Promise((r) => setTimeout(r, 20));
    }
    check("live: listener removed when it disconnects", left === 0, `(${left} left)`);
  } finally {
    server.closeAllConnections?.();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

if (failures) { console.log(`\n${failures} FAILED`); process.exit(1); }
console.log("\nall listen tests passed");
