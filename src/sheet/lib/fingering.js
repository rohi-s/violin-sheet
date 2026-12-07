// First-position fingering for the violin, for Western (G D A E) or Indian
// (Pa, Sa, Pa, Sa' — e.g. A3 D4 A4 D5 for Sa = D) tuning.

import { midiToName } from "./notation.js";

export const TUNING_INFO = {
  western: { name: "Western · G D A E", short: "G D A E" },
  indian: { name: "Indian · Pa Sa Pa Sa", short: "P̣ S P Ṡ" },
};

/** Open-string MIDI numbers, lowest string first. */
export function openStrings(tuning, saMidi) {
  if (tuning === "indian") return [saMidi - 5, saMidi, saMidi + 7, saMidi + 12];
  return [55, 62, 69, 76]; // G3 D4 A4 E5
}

export function stringLabels(tuning, saMidi) {
  return openStrings(tuning, saMidi).map((m) => midiToName(m).replace(/-?\d+$/, ""));
}

const FINGER = [
  { finger: 0, text: "open" },
  { finger: 1, text: "1st finger (low)" },
  { finger: 1, text: "1st finger" },
  { finger: 2, text: "2nd finger (low)" },
  { finger: 2, text: "2nd finger (high)" },
  { finger: 3, text: "3rd finger" },
  { finger: 3, text: "3rd finger (high) / 4th low" },
  { finger: 4, text: "4th finger (= next open string)" },
];

/**
 * Where to play `midi` in first position.
 * @returns {{string:number, semis:number, finger:number, text:string, shift:boolean}|null}
 *          null when the note is below the lowest open string.
 */
export function fingerFor(midi, tuning, saMidi) {
  const strings = openStrings(tuning, saMidi);
  let s = -1;
  for (let i = 0; i < strings.length; i++) if (strings[i] <= midi) s = i;
  if (s < 0) return null;
  const semis = midi - strings[s];
  if (semis > 7) return { string: s, semis, finger: 4, text: "beyond 1st position — shift up", shift: true };
  return { string: s, semis, ...FINGER[semis], shift: false };
}
