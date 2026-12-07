// Saddle-stitch booklet imposition + explicit pagination. Pure — no DOM, no React.
//
// A booklet page is half a sheet: A5 pages on A4, half-letter on Letter,
// half-legal on Legal, A4 on A3. Each sheet is printed landscape on both sides
// with two booklet pages side by side, the sheets are stacked (sheet 1 outside)
// and folded in the middle.
//
// For a booklet of N pages (N a multiple of 4), sheet i (0-based) carries
//   front (outside): [left: N − 2i,  right: 2i + 1]
//   back  (inside) : [left: 2i + 2,  right: N − 2i − 1]
// so 4 pages → front [4|1], back [2|3]; 8 pages → [8|1] [2|7] and [6|3] [4|5].
// The print/PDF is the sequence of sheet sides: odd PDF pages are fronts, even
// PDF pages are backs (duplex: "flip on short edge").

/** Sheet sizes in mm, landscape (w = long side). */
export const SHEETS = {
  A4: { label: "A4", w: 297, h: 210, page: "A5", pageLabel: "A5 (148 × 210 mm)" },
  Letter: { label: "Letter", w: 279.4, h: 215.9, page: "half-letter", pageLabel: "half-letter (5.5 × 8.5 in)" },
  // US Legal — the user prints with the dialog's "Legal" on Indian legal paper (216 × 346), 2026-11-24
  Legal: { label: "Legal", w: 355.6, h: 215.9, page: "half-legal", pageLabel: "half-legal (7 × 8.5 in)" },
  A3: { label: "A3", w: 420, h: 297, page: "A4", pageLabel: "A4 (210 × 297 mm)" },
};

/** Sheet + booklet page size in mm for a sheet name (unknown → A4). */
export function sheetGeometry(name) {
  const s = SHEETS[name] || SHEETS.A4;
  return { ...s, name: SHEETS[name] ? name : "A4", pw: s.w / 2, ph: s.h };
}

/** Pages rounded up to whole sheets (4 pages per sheet, at least one sheet). */
export const padTo4 = (n) => Math.max(4, Math.ceil(Math.max(0, n) / 4) * 4);
export const sheetsFor = (n) => padTo4(n) / 4;

/** Right-hand (recto) pages are odd; page 1 is the front cover. */
export const isRightPage = (p) => p % 2 === 1;

/** All sheets of an N-page booklet (N is padded to a multiple of 4). Page numbers are 1-based. */
export function impose(total) {
  const N = padTo4(total);
  const out = [];
  for (let i = 0; i < N / 4; i++) {
    out.push({ index: i, front: [N - 2 * i, 2 * i + 1], back: [2 * i + 2, N - 2 * i - 1] });
  }
  return out;
}

/** 0-based sheet (from the outside) that carries page p. */
export function sheetOfPage(p, total) {
  const N = padTo4(total);
  return p <= N / 2 ? Math.floor((p - 1) / 2) : Math.floor((N - p) / 2);
}

/**
 * Printed sides in output order — one PDF page each.
 * output: "both" (duplex: front, back, front, back…), "fronts" (sheet order) or
 * "backs" (reversed by default, for re-feeding the printed stack by hand).
 */
export function printSides(total, { output = "both", reverseBacks = true } = {}) {
  const sides = [];
  const sheets = impose(total);
  if (output === "fronts" || output === "both") {
    for (const s of sheets) {
      sides.push({ sheet: s.index, side: "front", left: s.front[0], right: s.front[1] });
      if (output === "both") sides.push({ sheet: s.index, side: "back", left: s.back[0], right: s.back[1] });
    }
  } else {
    const list = sheets.map((s) => ({ sheet: s.index, side: "back", left: s.back[0], right: s.back[1] }));
    sides.push(...(reverseBacks ? list.reverse() : list));
  }
  return sides;
}

/** Reading order as spreads: the cover alone, then 2–3, 4–5 …, the back cover alone. */
export function readingSpreads(total) {
  const N = padTo4(total);
  const out = [[null, 1]];
  for (let p = 2; p < N; p += 2) out.push([p, p + 1]);
  out.push([N, null]);
  return out;
}

/**
 * Creep compensation: inner sheets of a thick booklet stick out at the
 * fore-edge once folded, so their content is pushed toward the fold by
 * perSheet mm for every sheet they sit inside. Returns the shift in mm.
 */
export function creepShift(p, total, perSheet = 0) {
  if (!perSheet) return 0;
  return Math.round(sheetOfPage(p, total) * perSheet * 1000) / 1000;
}

/**
 * Lay out the booklet's pages in reading order.
 * spec = {
 *   cover: bool,                          page 1 is the front cover
 *   inside: { kind, pages } | null,       inside-cover matter (contents / notes / blank) after the cover
 *   startRight: bool,                     the first content page must be a right-hand page
 *   chunks: [{ id, pages, right }],       runs of content; each starts on a new page, `right` = on a right-hand page
 *   fill: { id, pages } | null,           content repeated to fill the booklet (blank manuscript, logs)
 *   minPages: number,                     at least this many pages in total (rounded up to sheets)
 * }
 * → { pages: [{ n, type, … }], total, sheets }
 * types: cover · inside (kind, page) · content (chunk, page, copy?) · blank (an alignment blank) · pad (padding before the back cover) · back
 */
export function planBooklet({ cover = true, inside = null, startRight = false, chunks = [], fill = null, minPages = 0 } = {}) {
  const pages = [];
  const push = (p) => pages.push({ n: pages.length + 1, ...p });
  if (cover) push({ type: "cover" });
  if (inside && inside.pages > 0) for (let k = 0; k < inside.pages; k++) push({ type: "inside", kind: inside.kind, page: k });
  let first = true;
  const place = (id, n, right, extra = {}) => {
    if ((right || (first && startRight)) && !isRightPage(pages.length + 1)) push({ type: "blank", reason: first ? "start" : "align" });
    for (let k = 0; k < Math.max(1, n); k++) push({ type: "content", chunk: id, page: k, ...extra });
    first = false;
  };
  for (const c of chunks) place(c.id, c.pages, !!c.right);
  if (fill && fill.pages > 0) {
    // at least one copy; more while a whole copy still fits before the back cover
    place(fill.id, fill.pages, !!fill.right, { copy: 0 });
    const target = padTo4(Math.max(minPages, pages.length + 1));
    for (let copy = 1; ; copy++) {
      const blank = fill.right && !isRightPage(pages.length + 1) ? 1 : 0;
      if (pages.length + blank + fill.pages + 1 > target) break;
      place(fill.id, fill.pages, !!fill.right, { copy });
    }
  }
  const total = padTo4(Math.max(minPages, pages.length + 1));
  while (pages.length < total - 1) push({ type: "pad" });
  push({ type: "back" });
  return { pages, total, sheets: total / 4 };
}

/**
 * Explicit pagination of one measured flow.
 * blocks: [{ top, bottom, keep?, brk? }] in flow order (px). `keep` = keep with
 * the next block (headings), `brk` = force a page break before the block.
 * height: the page body height (px). lead: room kept above a block that starts
 * a page (marks drawn above the box). end: the flow's total height.
 * → windows [{ start, end, y0, y1 }]: blocks [start, end) on the page and the
 * slice of the flow [y0, y1) it shows. A block taller than a page gets a page
 * to itself (and is clipped); a notation line is never split.
 */
export function paginate(blocks, height, { lead = 0, end = Infinity } = {}) {
  const n = blocks.length;
  if (!n) return [{ start: 0, end: 0, y0: 0, y1: Math.min(height, end === Infinity ? height : end) }];
  const startY = (i) => (i === 0 ? 0 : Math.max(blocks[i - 1].bottom, blocks[i].top - lead));
  const out = [];
  let i = 0;
  while (i < n) {
    const start = i;
    const y0 = startY(i);
    let j = i;
    while (j < n && (j === start || !blocks[j].brk) && blocks[j].bottom - y0 <= height + 0.5) j++;
    if (j === start) j = start + 1;
    if (j < n && !blocks[j].brk) {
      // never leave a heading (or anything marked keep) at the foot of a page
      // (unless the page would then hold nothing but headings)
      let k = j;
      while (k - 1 > start && blocks[k - 1].keep) k--;
      if (k < j && blocks[j - 1].keep && blocks.slice(start, k).some((b) => !b.keep)) j = k;
    }
    const lastBottom = Math.max(...blocks.slice(start, j).map((b) => b.bottom));
    const next = j < n ? startY(j) : (end === Infinity ? lastBottom : end);
    out.push({ start, end: j, y0, y1: Math.min(y0 + height, Math.max(lastBottom, next)) });
    i = j;
  }
  return out;
}

/** Which page of a paginated flow a y position (e.g. an article's top) falls on. */
export function pageAt(windows, y) {
  for (let k = windows.length - 1; k >= 0; k--) if (y >= windows[k].y0 - 0.5) return k;
  return 0;
}
