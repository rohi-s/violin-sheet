// Sargam exercises: a pattern is a whitespace-separated token list.
// Token = swara letter + optional octave mark:  S R G m P D N shuddha,
// r g d n komal, M tivra Ma;  ' = taar (upper) octave, , = mandra (lower).
// Example: "S R G m P D N S'  S' N D P m G R S"

import { SWARA_SHORT } from "./sur.js";

const IDX = { S: 0, r: 1, R: 2, g: 3, G: 4, m: 5, M: 6, P: 7, d: 8, D: 9, n: 10, N: 11 };
const TOKEN_RE = /^([SRGPDN]|[rgdn]|[mM])([',]?)$/;

export function parsePattern(str) {
  const tokens = [];
  for (const raw of str.trim().split(/\s+/)) {
    if (!raw) continue;
    const m = TOKEN_RE.exec(raw);
    if (!m) throw new Error(`Bad swara token: "${raw}"`);
    const idx = IDX[m[1]];
    const oct = m[2] === "'" ? 1 : m[2] === "," ? -1 : 0;
    tokens.push({ idx, oct, label: SWARA_SHORT[idx] + (m[2] || "") });
  }
  if (!tokens.length) throw new Error("Empty pattern");
  return tokens;
}

export const EXERCISES = {
  saral1: {
    name: "Saral alankar (S R G m …)",
    pattern: "S R G m P D N S'  S' N D P m G R S",
  },
  saral2: {
    name: "Triplet alankar (SRG RGm …)",
    pattern:
      "S R G  R G m  G m P  m P D  P D N  D N S'  " +
      "S' N D  N D P  D P m  P m G  m G R  G R S",
  },
  pairs: {
    name: "Paired (SS RR GG …)",
    pattern: "S S R R G G m m P P D D N N S' S'  S' S' N N D D P P m m G G R R S S",
  },
  quads: {
    name: "Chaugun groups (SRGm RGmP …)",
    pattern:
      "S R G m  R G m P  G m P D  m P D N  P D N S'  " +
      "S' N D P  N D P m  D P m G  P m G R  m G R S",
  },
};

export const EXERCISE_IDS = Object.keys(EXERCISES);
