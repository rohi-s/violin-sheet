// "Read sheet music" course — from the first line of the staff to fluent,
// advanced reading. Staff examples use the compact format of lib/staffText.js
// (rendered by components/Staff.jsx): "D4:q E4:e F#4:h r:q |" (w h q e s =
// whole…sixteenth, "." dotted, a digit for tuplets, "~" tie; r = rest; | bar),
// chords "D4+A4:h", marks after a second colon ("A4:q:dn,st,(" — see staffText.js).
//
// Chapter fields:
//   id, stage ("beginner" | "intermediate" | "advanced"), title, body: [paragraphs]
//   staffs: [{ notes, key, time, names, sargam (Sa, e.g. "D4"), count, bpm, caption, pickup }]
//   checks: [{ q, staff?, options, answer (index), why }] — "check yourself" questions
//   signs: [[symbol, meaning]] · sargamTable · quiz (embeds the Note reader)
//   trainers: ids from components/Trainers.jsx
// Every melody here is an original example written for this app, a scale or
// pattern, or public domain (Beethoven's Ode to Joy).

import { yt, link } from "./links.js";
import { BEGINNER } from "./course/beginner.js";
import { INTERMEDIATE } from "./course/intermediate.js";
import { ADVANCED } from "./course/advanced.js";

export const STAGES = [
  { id: "beginner", title: "Beginner", blurb: "The staff, first-position notes, rhythm, keys — and sargam on the staff." },
  { id: "intermediate", title: "Intermediate", blurb: "Sixteenths, syncopation, compound time, minor keys, 3rd position, bowing marks, road maps." },
  { id: "advanced", title: "Advanced", blurb: "Odd metres, layakari ratios, high positions, ornaments, chords & harmonics, fluent sight-reading." },
];




const withStage = (stage) => (c) => ({ ...c, stage });
export const COURSE = [
  ...BEGINNER.map(withStage("beginner")),
  ...INTERMEDIATE.map(withStage("intermediate")),
  ...ADVANCED.map(withStage("advanced")),
];

/** Chapters grouped by stage, in course order: [{ ...stage, chapters }]. */
export const courseByStage = () => STAGES.map((st) => ({ ...st, chapters: COURSE.filter((c) => c.stage === st.id) }));

export const COURSE_LINKS = [
  link("musictheory.net — free interactive lessons", "https://www.musictheory.net/lessons"),
  link("musictheory.net — note identification trainer", "https://www.musictheory.net/exercises/note"),
  yt("how to read sheet music for violin beginners"),
  yt("violin sight reading tips"),
  yt("compound time 6/8 explained"),
];

/** Plain text of a chapter (old `body` paragraphs or new `blocks`), for search. */
export function chapterText(c) {
  if (c.blocks) {
    const out = [c.intro || ""];
    for (const b of c.blocks) {
      if (b.p) out.push(b.p);
      if (b.key) out.push(b.key);
      if (b.steps) out.push(...b.steps);
      if (b.caption) out.push(b.caption);
      if (b.annotated?.marks) out.push(...b.annotated.marks.map((m) => `${m.label} ${m.text || ""}`));
      if (b.symbols) out.push(...b.symbols.map((x) => `${x.name} ${x.meaning}`));
      if (b.compare) out.push(...b.compare.map((x) => `${x.sargam} ${x.say}`));
    }
    return out.join(" ").replace(/\*\*/g, "");
  }
  return (c.body || []).join(" ");
}
