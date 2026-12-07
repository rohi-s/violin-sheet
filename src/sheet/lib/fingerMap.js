// Major-key spelling and first-position finger maps — pure, so node tests can check them.

const LET = ["C", "D", "E", "F", "G", "A", "B"];
const NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCS = { 1: "♯", "-1": "♭", 2: "𝄪", "-2": "𝄫", 0: "" };
export const DEG_SW = ["S", "R", "G", "m", "P", "D", "N"];

/** The seven notes of a major key, spelled: [{ letter, acc, pc, deg }]. */
export function majorSpelling(key = "D") {
  const L = key[0];
  const tonicPc = (NAT[L] + (key.includes("#") ? 1 : key.includes("b") ? -1 : 0) + 12) % 12;
  const li = LET.indexOf(L);
  return [0, 2, 4, 5, 7, 9, 11].map((st, k) => {
    const letter = LET[(li + k) % 7];
    const pc = (tonicPc + st) % 12;
    let d = (pc - NAT[letter] + 12) % 12;
    if (d > 6) d -= 12;
    return { letter, acc: ACCS[d], pc, deg: k };
  });
}

const OPEN_STRINGS = [["G", 55], ["D", 62], ["A", 69], ["E", 76]];

/**
 * First-position fingers on each string for a major key. 0 = open; fingers 1–4
 * take the scale notes up to the next open string (7 half steps). When the open
 * string isn't in the key there can be five notes in that span (A major on the G
 * string: G♯ A B C♯ D) — the lowest is then a "reach back" low 1st finger
 * (`extra: true`) and A B C♯ D take 1 2 3 4, as a teacher would finger it.
 */
export function fingerMap(key = "D") {
  const scale = majorSpelling(key);
  const byPc = new Map(scale.map((n) => [n.pc, n]));
  return OPEN_STRINGS.map(([name, open]) => {
    const fingers = [];
    if (byPc.has(open % 12)) fingers.push({ f: 0, semis: 0, midi: open, note: byPc.get(open % 12) });
    const span = [];
    for (let semis = 1; semis <= 7; semis++) {
      const n = byPc.get((open + semis) % 12);
      if (n) span.push({ semis, midi: open + semis, note: n });
    }
    const extra = span.length > 4 ? span.shift() : null;
    if (extra) fingers.push({ ...extra, f: 1, extra: true });
    span.slice(0, 4).forEach((x, k) => fingers.push({ ...x, f: k + 1 }));
    return { name, open, fingers };
  });
}

