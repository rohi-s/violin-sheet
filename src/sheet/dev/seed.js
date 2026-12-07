// DEV ONLY (loaded from main.jsx when the URL has ?seed): fills this browser
// profile with demo progress + media so the timeline can be checked visually.
// Turns hub sync off first so demo items never reach the real laptop folder.

import { setHubConfig } from "../lib/hub.js";
import { putFromHub, listAllMeta } from "../lib/recordings.js";
import { importProgress } from "../lib/store.js";
import { dayKey } from "../lib/dates.js";

setHubConfig({ enabled: false });

const DAY = 86400000;
const now = Date.now();

function wav(seconds, f0) {
  const sr = 8000;
  const n = Math.floor(seconds * sr);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  const peaks = new Array(160).fill(0);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const note = Math.floor(t * 2);
    const env = Math.min(1, (t * 2 - note) * 8) * (0.55 + 0.4 * Math.sin(note));
    const s = Math.sin(2 * Math.PI * f0 * Math.pow(2, (note % 8) / 12) * t) * env * 0.5;
    v.setInt16(44 + i * 2, s * 32767, true);
    const pi = Math.floor((i / n) * 160);
    peaks[pi] = Math.max(peaks[pi], Math.abs(s) * 1.8);
  }
  return { blob: new Blob([buf], { type: "audio/wav" }), peaks };
}

function photo(hue, label) {
  const c = document.createElement("canvas");
  c.width = 600; c.height = 800;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 600, 800);
  grd.addColorStop(0, `hsl(${hue} 60% 55%)`); grd.addColorStop(1, `hsl(${hue + 40} 50% 25%)`);
  g.fillStyle = grd; g.fillRect(0, 0, 600, 800);
  g.fillStyle = "rgba(255,255,255,.85)"; g.font = "bold 54px sans-serif"; g.fillText(label, 40, 740);
  g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(300, 330, 150, 220, 0.3, 0, Math.PI * 2); g.fill();
  const thumb = (() => { const t = document.createElement("canvas"); t.width = 270; t.height = 360; t.getContext("2d").drawImage(c, 0, 0, 270, 360); return t.toDataURL("image/jpeg", 0.7); })();
  return new Promise((res) => c.toBlob((b) => res({ blob: b, thumb }), "image/jpeg", 0.8));
}

// Fixed ids + skip-existing: the seed is resumable when the page is cut short.
async function put(id, blob, meta) {
  const now2 = meta.createdAt;
  await putFromHub({ id, starred: false, notes: "", size: blob.size, ...meta, updatedAt: now2 }, blob);
}

(async () => {
  const have = new Set((await listAllMeta()).map((m) => m.id));
  const practice = {};
  for (let d = 70; d >= 0; d--) if (d % 7 !== 3 && (d < 20 || d % 3)) practice[dayKey(now - d * DAY)] = 600 + ((d * 397) % 1800);
  importProgress(JSON.stringify({
    state: {
      done: { "l0-parts": now - 60 * DAY, "l0-bowhold": now - 52 * DAY, "rm-staff": now - 40 * DAY, "song-twinkle": now - 21 * DAY, "ex-saral": now - 2 * DAY, "vis-sound": now - DAY },
      exLog: { "ex-saral": [[now - 30 * DAY, 60], [now - 18 * DAY, 72], [now - 9 * DAY, 84], [now - 2 * DAY, 96]] },
      practice,
      settings: {},
    },
  }));
  const takes = [[45, 0.0], [30, 0.4], [16, 0.6], [3, 0.8], [0.2, 1]];
  for (const [d, q] of takes) {
    const id = `demo-take-${d}`;
    if (have.has(id)) continue;
    const { blob, peaks } = wav(6 + q * 4, 220 + q * 40);
    await put(id, blob, {
      kind: "audio", title: "Saral alankar · take", mime: "audio/wav", durationSec: 6 + q * 4, peaks, createdAt: now - d * DAY,
      linkedId: "ex-saral", linkedKind: "exercise", linkedTitle: "Saral alankar", bpm: 60 + Math.round(q * 36), rating: 1 + Math.round(q * 4),
      notes: q > 0.7 ? "Bow straighter now; Ga still a bit flat" : "", device: d > 10 ? "laptop" : "phone",
    });
  }
  const pics = [[58, 200, "posture · Sep"], [33, 230, "bow hold"], [12, 260, "posture · Oct"], [1, 290, "posture · Nov"]];
  for (const [d, hue, label] of pics) {
    const id = `demo-photo-${d}`;
    if (have.has(id)) continue;
    const { blob, thumb } = await photo(hue, label);
    await put(id, blob, { kind: "photo", title: `Photo · ${label}`, mime: "image/jpeg", thumb, width: 600, height: 800, createdAt: now - d * DAY, tag: label.startsWith("bow") ? "bow-hold" : "posture", device: "phone" });
  }
  document.title = "seeded";
})();
