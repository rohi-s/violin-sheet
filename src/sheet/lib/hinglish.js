// Hinglish (Roman-script Hindi + English music words) overlays for lessons and Read-music chapters.
// Pure — the data lives in data/hinglish/*.js (loaded lazily by lib/useHinglish.js) and the English
// "why" texts in data/why/*.js. tests/hinglish.test.mjs runs the validators below over everything.
//
// Lesson overlay  { goal, why, steps[], mistakes[]?, tip?, ready[], songs? }
//   steps/mistakes: same count as English · tip only when English has one
//   ready: same length as the English list — a string where the English is a statement (or has `text`),
//          null where the check writes its own text (exercise, chapter, visual…)
//   songs: { songId: note } for every "Play it" piece that has a note
// Chapter overlay { why, intro, blocks[], checks[] }
//   blocks: same length as English; null for blocks with no words (charts, plain staffs); otherwise
//           only the word fields of that block, same shape (see BLOCK_REQUIRED / BLOCK_OPTIONAL)
//   checks: [{ q, why, options? }] — options only when they need words changed (same count)

/** English with Hinglish laid over it: strings replaced, arrays by index, objects by key (only keys English has). */
export function mergeText(en, hi) {
  if (hi == null) return en;
  if (typeof en === "string") return typeof hi === "string" && hi.trim() ? hi : en;
  if (Array.isArray(en)) return Array.isArray(hi) ? en.map((x, i) => mergeText(x, hi[i])) : en;
  if (en && typeof en === "object" && typeof hi === "object" && !Array.isArray(hi)) {
    const o = { ...en };
    for (const k of Object.keys(hi)) if (k in en) o[k] = mergeText(en[k], hi[k]);
    return o;
  }
  return en;
}

const DEVANAGARI = /[ऀ-ॿ]/;
const isStr = (v) => typeof v === "string" && v.trim().length > 0;

function strings(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, out));
  return out;
}

function scriptErrors(hi, where) {
  return strings(hi).filter((t) => DEVANAGARI.test(t)).map((t) => `${where}: Devanagari script — write Hinglish in Roman letters: "${t.slice(0, 40)}"`);
}

function sameList(en, hi, where, errs, { required = true } = {}) {
  if (!en?.length) { if (hi != null) errs.push(`${where}: English has none — leave it out`); return; }
  if (!Array.isArray(hi)) { if (required) errs.push(`${where}: missing (${en.length} items)`); return; }
  if (hi.length !== en.length) errs.push(`${where}: ${hi.length} items, English has ${en.length}`);
  hi.forEach((t, i) => { if (!isStr(t)) errs.push(`${where}[${i}]: empty`); });
}

/** Problems with one lesson's overlay ([] = fine). `songs` = lessonSongs(l). */
export function lessonOverlayErrors(l, hi, songs = []) {
  const errs = [];
  const w = `lesson ${l.id}`;
  if (!hi || typeof hi !== "object") return [`${w}: no Hinglish`];
  for (const k of Object.keys(hi)) if (!["goal", "why", "steps", "mistakes", "tip", "ready", "songs"].includes(k)) errs.push(`${w}: unknown field "${k}"`);
  for (const k of ["goal", "why"]) if (!isStr(hi[k])) errs.push(`${w}: ${k} missing`);
  sameList(l.steps, hi.steps, `${w} steps`, errs);
  sameList(l.mistakes, hi.mistakes, `${w} mistakes`, errs);
  if (l.tip ? !isStr(hi.tip) : hi.tip != null) errs.push(`${w}: tip ${l.tip ? "missing" : "— English has none"}`);
  const ready = l.ready || [];
  if (!Array.isArray(hi.ready) || hi.ready.length !== ready.length) errs.push(`${w}: ready must have ${ready.length} entries (null for tracked checks)`);
  else ready.forEach((c, i) => {
    const words = typeof c === "string" || !!(c && c.text);
    if (words && !isStr(hi.ready[i])) errs.push(`${w} ready[${i}]: needs Hinglish for "${(typeof c === "string" ? c : c.text).slice(0, 40)}"`);
    if (!words && hi.ready[i] != null) errs.push(`${w} ready[${i}]: tracked check writes its own text — use null`);
  });
  const noted = songs.filter((x) => x.note);
  for (const x of noted) if (!isStr(hi.songs?.[x.id])) errs.push(`${w}: song note for ${x.id} missing`);
  for (const id of Object.keys(hi.songs || {})) if (!noted.some((x) => x.id === id)) errs.push(`${w}: songs.${id} — no such note in English`);
  return errs.concat(scriptErrors(hi, w));
}

// Word fields per chapter block. Required ones must be translated; optional ones (names, labels) may stay English.
const BLOCK_REQUIRED = ["p", "key", "heading", "caption", "steps", "annotated.marks[].text", "symbols[].meaning"];
const BLOCK_OPTIONAL = ["title", "head", "annotated.marks[].label", "symbols[].name", "symbols[].say", "compare[].say", "compare[].note"];

function textPaths(b) {
  const req = [];
  const opt = [];
  const put = (list, p) => list.push(p);
  for (const spec of BLOCK_REQUIRED.concat(BLOCK_OPTIONAL)) {
    const list = BLOCK_REQUIRED.includes(spec) ? req : opt;
    const m = spec.match(/^(\w+)(?:\.(\w+))?\[\]\.(\w+)$/);
    if (m) {
      const [, a, b2, f] = m;
      const arr = b2 ? b[a]?.[b2] : b[a];
      if (Array.isArray(arr)) arr.forEach((x, i) => { if (typeof x?.[f] === "string") put(list, b2 ? `${a}.${b2}.${i}.${f}` : `${a}.${i}.${f}`); });
    } else if (spec === "steps" || spec === "head") {
      if (Array.isArray(b[spec])) b[spec].forEach((x, i) => typeof x === "string" && put(list, `${spec}.${i}`));
    } else if (typeof b[spec] === "string" && !(spec === "key" && Object.keys(b)[0] !== "key")) put(list, spec);
  }
  return { req, opt };
}

const at = (o, p) => p.split(".").reduce((v, k) => (v == null ? v : v[k]), o);

function allPaths(o, pre = "", out = []) {
  if (o == null) return out;
  if (typeof o !== "object") { out.push(pre); return out; }
  for (const [k, v] of Object.entries(o)) {
    if (v == null) continue;
    allPaths(v, pre ? `${pre}.${k}` : k, out);
  }
  return out;
}

/** Problems with one chapter's overlay ([] = fine). */
export function chapterOverlayErrors(c, hi) {
  const errs = [];
  const w = `chapter ${c.id}`;
  if (!hi || typeof hi !== "object") return [`${w}: no Hinglish`];
  for (const k of Object.keys(hi)) if (!["why", "intro", "blocks", "checks"].includes(k)) errs.push(`${w}: unknown field "${k}"`);
  if (!isStr(hi.why)) errs.push(`${w}: why missing`);
  if (c.intro ? !isStr(hi.intro) : hi.intro != null) errs.push(`${w}: intro ${c.intro ? "missing" : "— English has none"}`);
  const blocks = c.blocks || [];
  if (!Array.isArray(hi.blocks) || hi.blocks.length !== blocks.length) errs.push(`${w}: blocks must have ${blocks.length} entries (null for blocks without words)`);
  else blocks.forEach((b, i) => {
    const h = hi.blocks[i];
    const { req, opt } = textPaths(b);
    const bw = `${w} block ${i} (${Object.keys(b)[0]})`;
    if (!req.length && !opt.length) { if (h != null) errs.push(`${bw}: has no words — use null`); return; }
    if (h == null) { if (req.length) errs.push(`${bw}: missing (needs ${req.join(", ")})`); return; }
    for (const p of req) if (!isStr(at(h, p))) errs.push(`${bw}: ${p} missing`);
    const ok = new Set(req.concat(opt));
    for (const p of allPaths(h)) {
      if (!ok.has(p)) errs.push(`${bw}: "${p}" is not a word field of this block`);
      else if (!isStr(at(h, p))) errs.push(`${bw}: ${p} empty`);
    }
  });
  const checks = c.checks || [];
  if (checks.length) {
    if (!Array.isArray(hi.checks) || hi.checks.length !== checks.length) errs.push(`${w}: checks must have ${checks.length} entries`);
    else checks.forEach((q, i) => {
      const h = hi.checks[i] || {};
      for (const k of Object.keys(h)) if (!["q", "why", "options"].includes(k)) errs.push(`${w} check ${i}: unknown field "${k}"`);
      if (!isStr(h.q) || !isStr(h.why)) errs.push(`${w} check ${i}: q and why needed`);
      if (h.options != null && (!Array.isArray(h.options) || h.options.length !== q.options.length || !h.options.every(isStr))) errs.push(`${w} check ${i}: options must be ${q.options.length} strings`);
    });
  } else if (hi.checks != null) errs.push(`${w}: English has no checks`);
  return errs.concat(scriptErrors(hi, w));
}

/** A lesson's words in Hinglish (falls back to English per field). */
export function lessonInHinglish(l, hi) {
  if (!hi) return l;
  return {
    ...l,
    goal: isStr(hi.goal) ? hi.goal : l.goal,
    steps: mergeText(l.steps, hi.steps),
    mistakes: mergeText(l.mistakes, hi.mistakes),
    tip: l.tip && isStr(hi.tip) ? hi.tip : l.tip,
  };
}

/** A chapter's words in Hinglish (falls back to English per field). */
export function chapterInHinglish(c, hi) {
  if (!hi) return c;
  return {
    ...c,
    intro: c.intro && isStr(hi.intro) ? hi.intro : c.intro,
    blocks: (c.blocks || []).map((b, i) => {
      const h = hi.blocks?.[i];
      if (!h) return b;
      const out = mergeText(b, h);
      return out;
    }),
    checks: (c.checks || []).map((q, i) => mergeText(q, hi.checks?.[i])),
  };
}
