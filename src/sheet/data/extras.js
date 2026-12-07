// Core vs Extra on lesson pages (user, 2026-11-23: "I want expertise in music, but I don't want to get
// stuck in theory instead of actual playing").
//   Core  = the steps, the animated lessons, the trainers, and whatever the lesson's "Ready" list asks
//           for (its exercises, its piece — or the first piece when it names none).
//   Extra = theory chapters (EXTRA_CHAPTERS), more pieces and drills the Ready list doesn't ask for, and
//           outside videos. Extras never count toward "Ready x/y".
// A lesson can override with `extra: [id]` / `core: [id]` (exercise, song or chapter ids).

import { lessonSongs } from "./lessons.js";

/** Read-music chapters that are background theory rather than something you need to read what you play. */
export const EXTRA_CHAPTERS = new Set([
  "rm-rests", // "Rests in depth" — the basics are in rm-rhythm
  "rm-intervals",
  "rm-minor", // minor keys & the circle of fifths
  "rm-accidental-rules", // "in depth" — the basic rule is in rm-accidentals
  "rm-modes", // thaats & Western modes
  "rm-odd",
  "rm-tuplets",
]);

export const isExtraChapter = (id) => EXTRA_CHAPTERS.has(id);

/** Set of exercise / song / chapter ids that are Extra in this lesson. */
export function lessonExtras(l) {
  const ready = l.ready || [];
  const exIn = new Set(ready.filter((c) => c && c.ex).map((c) => c.ex));
  const songIn = new Set(ready.filter((c) => c && c.song).map((c) => c.song));
  const extra = new Set(l.extra || []);
  for (const id of l.exercises || []) if (exIn.size && !exIn.has(id)) extra.add(id);
  lessonSongs(l).forEach((x, i) => { if (songIn.size ? !songIn.has(x.id) : i > 0) extra.add(x.id); });
  for (const id of l.read || []) if (EXTRA_CHAPTERS.has(id)) extra.add(id);
  for (const c of ready) if (c && c.chapter && EXTRA_CHAPTERS.has(c.chapter)) extra.add(c.chapter);
  for (const id of l.core || []) extra.delete(id);
  return extra;
}

/** Is this "ready" check about an Extra item? (Statements, trainers, visuals and takes are always Core.) */
export function isExtraCheck(c, extra) {
  if (!c || typeof c !== "object") return false;
  const id = c.chapter || c.ex || c.song;
  return !!id && extra.has(id);
}
