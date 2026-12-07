// Turning picked/captured files into library items: photos are re-encoded to
// a sensible size (which also drops EXIF, e.g. GPS location), videos get a
// poster thumbnail, audio gets duration + waveform peaks.

import { addRecording } from "./recordings.js";
import { computePeaks } from "./recorder.js";
import { getCtx } from "./audio.js";

export const kindOf = (mime = "") =>
  mime.startsWith("image/") ? "photo" : mime.startsWith("video/") ? "video" : mime.startsWith("audio/") ? "audio" : null;

const MAX_PHOTO = 2048;
const THUMB = 360;

function canvasOf(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
const toBlob = (canvas, type, q) => new Promise((res) => canvas.toBlob(res, type, q));

async function loadImage(file) {
  if (typeof createImageBitmap === "function") {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { /* fall back to <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function preparePhoto(file) {
  const img = await loadImage(file);
  const w = img.width;
  const h = img.height;
  const s = Math.min(1, MAX_PHOTO / Math.max(w, h));
  const big = canvasOf(w * s, h * s);
  big.getContext("2d").drawImage(img, 0, 0, big.width, big.height);
  const blob = (await toBlob(big, "image/jpeg", 0.88)) || file;
  const ts = Math.min(1, THUMB / Math.max(w, h));
  const small = canvasOf(w * ts, h * ts);
  small.getContext("2d").drawImage(img, 0, 0, small.width, small.height);
  img.close?.();
  return { blob, mime: blob.type || "image/jpeg", thumb: small.toDataURL("image/jpeg", 0.72), width: big.width, height: big.height };
}

function once(el, ev, ms) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(`${ev} timeout`)), ms);
    el.addEventListener(ev, () => { clearTimeout(t); res(); }, { once: true });
    el.addEventListener("error", () => { clearTimeout(t); rej(new Error("media error")); }, { once: true });
  });
}

export async function prepareVideo(file) {
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = url;
  let thumb = null;
  let durationSec = 0;
  let width = 0;
  let height = 0;
  try {
    await once(v, "loadedmetadata", 8000);
    durationSec = isFinite(v.duration) ? v.duration : 0;
    width = v.videoWidth;
    height = v.videoHeight;
    v.currentTime = Math.min(1, durationSec / 3 || 0.1);
    await once(v, "seeked", 8000);
    const s = Math.min(1, THUMB / Math.max(width, height));
    const c = canvasOf(width * s, height * s);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    thumb = c.toDataURL("image/jpeg", 0.72);
  } catch { /* thumbnail is optional */ }
  URL.revokeObjectURL(url);
  return { blob: file, mime: file.type || "video/mp4", thumb, durationSec, width, height };
}

export async function prepareAudio(file) {
  let durationSec = 0;
  let peaks = null;
  if (file.size < 80e6) {
    try {
      const buf = await getCtx().decodeAudioData(await file.arrayBuffer());
      durationSec = buf.duration;
      peaks = computePeaks(buf.getChannelData(0), 160);
    } catch { /* format the browser can't decode — still keep it */ }
  }
  if (!durationSec) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("audio");
    a.preload = "metadata";
    a.src = url;
    try { await once(a, "loadedmetadata", 6000); durationSec = isFinite(a.duration) ? a.duration : 0; } catch { /* unknown */ }
    URL.revokeObjectURL(url);
  }
  return { blob: file, mime: file.type || "audio/webm", durationSec, peaks };
}

const fmtDay = (ts) => new Date(ts).toLocaleDateString([], { day: "numeric", month: "short" });

/**
 * Save picked/captured files to the library.
 * base: fields applied to every item (link, tag…). `fresh`: the file was just
 * captured (use "now"), otherwise use the file's own date (gallery imports keep
 * their original day on the timeline).
 */
export async function importFiles(files, base = {}, { fresh = false } = {}) {
  const saved = [];
  for (const file of Array.from(files || [])) {
    const kind = kindOf(file.type) || (/\.(jpe?g|png|webp|heic)$/i.test(file.name) ? "photo" : /\.(mp4|mov|webm|3gp)$/i.test(file.name) ? "video" : "audio");
    const prep = kind === "photo" ? await preparePhoto(file).catch(() => ({ blob: file, mime: file.type || "image/jpeg" }))
      : kind === "video" ? await prepareVideo(file)
      : await prepareAudio(file);
    const own = file.lastModified && file.lastModified < Date.now() + 6e4 && file.lastModified > 946684800000 ? file.lastModified : Date.now();
    const createdAt = fresh ? Date.now() : own;
    const label = kind === "photo" ? "Photo" : kind === "video" ? "Video" : "Take";
    const { blob, ...rest } = prep;
    saved.push(await addRecording(blob, {
      kind,
      title: base.linkedTitle ? `${base.linkedTitle} · ${label.toLowerCase()}` : `${label} · ${fmtDay(createdAt)}`,
      ...rest,
      ...base,
      createdAt,
    }));
  }
  return saved;
}
