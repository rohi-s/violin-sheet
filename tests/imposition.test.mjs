// Booklet imposition, pagination and saved booklets (lib/imposition.js, lib/booklets.js).
import {
  SHEETS, sheetGeometry, padTo4, sheetsFor, isRightPage, impose, sheetOfPage, printSides,
  readingSpreads, creepShift, planBooklet, paginate, pageAt,
} from "../src/sheet/lib/imposition.js";
import {
  loadShelf, saveShelf, newBook, currentBook, patchBook, addBook, removeBook, duplicateBook,
  itemKey, addItem, toggleItem, moveItem, removeItemAt, catalog, filterCatalog, resolveItem, uniqueTitle, SHELF_KEY, LEGACY_BOOK_KEY,
} from "../src/sheet/lib/booklets.js";

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!cond) failures++;
};
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- sizes ----------
check("A4 sheet → A5 pages", eq([sheetGeometry("A4").pw, sheetGeometry("A4").ph], [148.5, 210]));
check("Letter → half-letter 5.5 × 8.5 in", Math.abs(sheetGeometry("Letter").pw - 139.7) < 1e-9 && sheetGeometry("Letter").ph === 215.9);
check("Legal → half-legal 7 × 8.5 in", Math.abs(sheetGeometry("Legal").pw - 177.8) < 1e-9 && sheetGeometry("Legal").ph === 215.9);
check("unknown sheet falls back to A4", sheetGeometry("B5").name === "A4");
check("every sheet is landscape", Object.values(SHEETS).every((s) => s.w > s.h));

// ---------- padding ----------
check("padTo4", eq([0, 1, 2, 3, 4, 5, 8, 9, 13].map(padTo4), [4, 4, 4, 4, 4, 8, 8, 12, 16]));
check("sheetsFor", eq([1, 4, 5, 12, 13].map(sheetsFor), [1, 1, 2, 3, 4]));
check("odd pages are right-hand pages", isRightPage(1) && !isRightPage(2) && isRightPage(3));

// ---------- imposition ----------
check("4 pages → front [4|1], back [2|3]", eq(impose(4), [{ index: 0, front: [4, 1], back: [2, 3] }]));
check("8 pages → [8|1] [2|7] · [6|3] [4|5]", eq(impose(8), [{ index: 0, front: [8, 1], back: [2, 7] }, { index: 1, front: [6, 3], back: [4, 5] }]));
for (let n = 1; n <= 20; n++) {
  const N = padTo4(n);
  const sheets = impose(n);
  const all = sheets.flatMap((s) => [...s.front, ...s.back]).sort((a, b) => a - b);
  const ok = sheets.length === N / 4
    && eq(all, Array.from({ length: N }, (_, i) => i + 1))
    && sheets.every((s) => s.front[0] + s.front[1] === N + 1 && s.back[0] + s.back[1] === N + 1)
    && sheets.every((s) => !isRightPage(s.front[0]) && isRightPage(s.front[1]) && !isRightPage(s.back[0]) && isRightPage(s.back[1]))
    // the back of a sheet carries the pages that face its front's right page when folded
    && sheets.every((s) => s.back[0] === s.front[1] + 1 && s.back[1] === s.front[0] - 1)
    && sheets.every((s) => [...s.front, ...s.back].every((p) => sheetOfPage(p, n) === s.index));
  check(`${n} page(s): ${N / 4} sheet(s), every page once, pairs sum to ${N + 1}, sheetOfPage agrees`, ok);
}

// ---------- print order ----------
const sides8 = printSides(8);
check("duplex order: odd PDF pages = fronts, even = backs", eq(sides8.map((x) => `${x.sheet}${x.side[0]}:${x.left}|${x.right}`), ["0f:8|1", "0b:2|7", "1f:6|3", "1b:4|5"]));
check("fronts only, sheet order", eq(printSides(12, { output: "fronts" }).map((x) => [x.left, x.right]), [[12, 1], [10, 3], [8, 5]]));
check("backs only, reversed for re-feeding", eq(printSides(12, { output: "backs" }).map((x) => [x.left, x.right]), [[6, 7], [4, 9], [2, 11]]));
check("backs only, not reversed", eq(printSides(12, { output: "backs", reverseBacks: false }).map((x) => [x.left, x.right]), [[2, 11], [4, 9], [6, 7]]));
check("fronts + backs cover every page", eq(
  [...printSides(16, { output: "fronts" }), ...printSides(16, { output: "backs" })].flatMap((x) => [x.left, x.right]).sort((a, b) => a - b),
  Array.from({ length: 16 }, (_, i) => i + 1)));

// ---------- reading spreads ----------
check("spreads: cover alone, pairs, back alone", eq(readingSpreads(8), [[null, 1], [2, 3], [4, 5], [6, 7], [8, null]]));
check("spreads for 4", eq(readingSpreads(4), [[null, 1], [2, 3], [4, null]]));

// ---------- creep ----------
check("creep: outer sheet never moves", creepShift(1, 16, 0.2) === 0 && creepShift(16, 16, 0.2) === 0 && creepShift(2, 16, 0.2) === 0);
check("creep: innermost sheet of 16 pages moves 3 × per-sheet", creepShift(8, 16, 0.2) === 0.6 && creepShift(9, 16, 0.2) === 0.6);
check("creep: grows sheet by sheet", eq([1, 3, 5, 7, 9, 11, 13, 15].map((p) => creepShift(p, 16, 0.1)), [0, 0.1, 0.2, 0.3, 0.3, 0.2, 0.1, 0]));
check("creep off = 0", creepShift(8, 16, 0) === 0);

// ---------- booklet plan ----------
const types = (plan) => plan.pages.map((p) => (p.type === "content" ? `c${p.chunk}.${p.page}` : p.type === "inside" ? `i:${p.kind}` : p.type)).join(" ");
let plan = planBooklet({ chunks: [{ id: "s", pages: 1 }] });
check("short song: cover, music, pad, back = 1 sheet", plan.total === 4 && types(plan) === "cover cs.0 pad back", types(plan));
plan = planBooklet({ chunks: [{ id: "s", pages: 2 }] });
check("2-page song: music on 2–3 (the inside spread)", types(plan) === "cover cs.0 cs.1 back", types(plan));
plan = planBooklet({ startRight: true, chunks: [{ id: "s", pages: 1 }] });
check("start music on a right-hand page leaves page 2 blank", types(plan) === "cover blank cs.0 back" && plan.pages[1].reason === "start", types(plan));
plan = planBooklet({ startRight: true, chunks: [{ id: "s", pages: 2 }] });
check("startRight with 2 pages → 8 pages, padding before the back cover", plan.total === 8 && types(plan) === "cover blank cs.0 cs.1 pad pad pad back", types(plan));
plan = planBooklet({ inside: { kind: "contents", pages: 1 }, chunks: [{ id: "a", pages: 1, right: true }, { id: "b", pages: 2, right: true }, { id: "c", pages: 1, right: true }] });
check("book: each piece on a right-hand page", types(plan) === "cover i:contents ca.0 blank cb.0 cb.1 cc.0 back", types(plan));
plan = planBooklet({ inside: { kind: "contents", pages: 1 }, chunks: [{ id: "a", pages: 3, right: true }, { id: "b", pages: 1, right: true }] });
check("book: a 3-page piece pushes the next one to a right-hand page", types(plan) === "cover i:contents ca.0 ca.1 ca.2 blank cb.0 back", types(plan));
check("book: content starts are all odd pages", plan.pages.filter((p) => p.type === "content" && p.page === 0).every((p) => isRightPage(p.n)));
plan = planBooklet({ inside: { kind: "contents", pages: 2 }, startRight: true, chunks: [{ id: "a", pages: 1 }] });
check("2-page contents + startRight → music on page 5", plan.pages.find((p) => p.type === "content").n === 5, types(plan));
plan = planBooklet({ cover: false, chunks: [{ id: "s", pages: 3 }] });
check("no cover: music from page 1, last page is the back", types(plan) === "cs.0 cs.1 cs.2 back", types(plan));
plan = planBooklet({ fill: { id: "m", pages: 1 }, minPages: 8 });
check("manuscript fill: every inner page is manuscript", types(plan) === "cover cm.0 cm.0 cm.0 cm.0 cm.0 cm.0 back" && plan.pages[6].copy === 5, types(plan));
plan = planBooklet({ fill: { id: "l", pages: 2 }, minPages: 8 });
check("2-page fill: whole copies only, then padding", types(plan) === "cover cl.0 cl.1 cl.0 cl.1 cl.0 cl.1 back", types(plan));
plan = planBooklet({ fill: { id: "l", pages: 2 }, minPages: 4 });
check("fill always places one copy", types(plan) === "cover cl.0 cl.1 back", types(plan));
for (let n = 0; n <= 20; n++) {
  const p = planBooklet({ startRight: n % 2 === 0, chunks: n ? [{ id: "x", pages: n }] : [] });
  const ok = p.total % 4 === 0 && p.pages.length === p.total && p.pages.every((x, i) => x.n === i + 1)
    && p.pages[0].type === "cover" && p.pages[p.total - 1].type === "back"
    && p.pages.filter((x) => x.type === "content").length === n;
  check(`plan with ${n} content page(s) is whole sheets`, ok, `${p.total}`);
}

// ---------- pagination ----------
const B = (h, keep) => ({ h, keep });
const flow = (list, gap = 10) => { let y = 0; return list.map((b) => { const r = { top: y, bottom: y + b.h, keep: !!b.keep, brk: !!b.brk }; y += b.h + gap; return r; }); };
let blocks = flow([B(40), B(60), B(60), B(60)]);
let pages = paginate(blocks, 200);
check("packs blocks while they fit", eq(pages.map((p) => [p.start, p.end]), [[0, 3], [3, 4]]), JSON.stringify(pages));
check("windows are contiguous slices", pages[0].y0 === 0 && pages[0].y1 === pages[1].y0 && pages[1].y0 === blocks[3].top);
blocks = flow([B(40, true), B(60), B(60, true), B(60)]);
pages = paginate(blocks, 200);
check("a heading moves to the next page with its first line", eq(pages.map((p) => [p.start, p.end]), [[0, 2], [2, 4]]), JSON.stringify(pages));
check("…and the page it left ends before the heading", pages[0].y1 <= blocks[2].top);
blocks = flow([B(30, true), B(30, true), B(250), B(20)]);
pages = paginate(blocks, 200);
check("an oversized block gets a page of its own, headings stay with it", eq(pages.map((p) => [p.start, p.end]), [[0, 2], [2, 3], [3, 4]]), JSON.stringify(pages));
blocks = flow([B(40), B(40), { h: 40, brk: true }, B(40)]);
pages = paginate(blocks, 500);
check("forced break", eq(pages.map((p) => [p.start, p.end]), [[0, 2], [2, 4]]));
blocks = flow([B(100), B(100), B(100)], 30);
pages = paginate(blocks, 240, { lead: 16 });
check("lead keeps room above a block that starts a page", pages[1].y0 === blocks[2].top - 16 && pages[0].y1 <= pages[1].y0, JSON.stringify(pages));
check("no blocks → one empty page", eq(paginate([], 300), [{ start: 0, end: 0, y0: 0, y1: 300 }]));
blocks = flow(Array.from({ length: 30 }, () => B(50)));
pages = paginate(blocks, 400);
check("every block lands on exactly one page", eq(pages.flatMap((p) => Array.from({ length: p.end - p.start }, (_, k) => p.start + k)), blocks.map((_, i) => i)));
check("no page overflows", pages.every((p) => blocks.slice(p.start, p.end).every((b) => b.bottom - p.y0 <= 400) && p.y1 - p.y0 <= 400));
check("pageAt finds the page of a position", pageAt(pages, blocks[9].top) === 1 && pageAt(pages, 0) === 0);

// ---------- saved booklets ----------
const mem = (init = {}) => { const m = { ...init }; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
let st = mem({ [LEGACY_BOOK_KEY]: JSON.stringify(["song-twinkle", "song-mary", "song-twinkle"]) });
let shelf = loadShelf(st, { legacyTitle: "Old book" });
check("legacy book migrates to a named booklet", shelf.books.length === 1 && currentBook(shelf).title === "Old book"
  && eq(currentBook(shelf).items, [{ kind: "song", id: "song-twinkle" }, { kind: "song", id: "song-mary" }]));
saveShelf(st, shelf);
check("shelf round-trips through storage", eq(loadShelf(st), shelf) && !!st.m[SHELF_KEY]);
shelf = addBook(shelf, newBook("Raags"));
check("new booklet becomes current", currentBook(shelf).title === "Raags" && shelf.books.length === 2);
shelf = patchBook(shelf, shelf.current, { items: [{ kind: "song", id: "song-yaman-teentaal", v: "main" }, { kind: "exercise", id: "ex-saral" }, { kind: "exercise", id: "ex-saral" }] });
check("patch dedupes items", currentBook(shelf).items.length === 2);
shelf = duplicateBook(shelf, shelf.current);
check("duplicate copies items under a new id", shelf.books.length === 3 && currentBook(shelf).title === "Raags (copy)" && currentBook(shelf).items.length === 2);
const dupId = shelf.current;
shelf = removeBook(shelf, dupId);
check("delete falls back to another booklet", shelf.books.length === 2 && shelf.current !== dupId);
check("deleting the last booklet leaves an empty one", removeBook({ current: "a", books: [{ id: "a", title: "x", items: [] }] }, "a").books.length === 1);
check("unique titles for new booklets", uniqueTitle({ books: [{ title: "My songbook" }, { title: "My songbook 2" }] }) === "My songbook 3" && uniqueTitle({ books: [] }) === "My songbook");
check("garbage in storage → a fresh shelf", loadShelf(mem({ [SHELF_KEY]: "{not json" })).books.length === 1);

const items = [{ kind: "song", id: "a" }, { kind: "song", id: "b", v: "ver-1" }, { kind: "exercise", id: "c" }];
check("itemKey: main version is the default", itemKey({ kind: "song", id: "a" }) === itemKey({ kind: "song", id: "a", v: "main" }));
check("addItem ignores duplicates", addItem(items, { kind: "song", id: "a", v: "main" }).length === 3);
check("toggleItem removes then adds", toggleItem(items, { kind: "exercise", id: "c" }).length === 2 && toggleItem(items, { kind: "song", id: "z" }).length === 4);
check("moveItem down / up", eq(moveItem(items, 0, 2).map((x) => x.id), ["b", "c", "a"]) && eq(moveItem(items, 2, 0).map((x) => x.id), ["c", "a", "b"]));
check("removeItemAt", eq(removeItemAt(items, 1).map((x) => x.id), ["a", "c"]));

const state = {
  customSongs: [{ id: "my-1", title: "My tune", category: "Traditional", taal: "dadra", sections: [{ name: "A", lines: ["S R G -"] }] }],
  songVersions: { "ver-x": { id: "ver-x", songId: "song-twinkle", name: "With lyrics", createdAt: 1, sections: [{ name: "V", lines: ["S S P P"] }] } },
  songEdits: {},
};
const cat = catalog(state);
check("catalog lists built-in songs, versions, own songs and exercises",
  cat.some((e) => e.key === "song:song-twinkle:main") && cat.some((e) => e.key === "song:song-twinkle:ver-x" && e.version === "With lyrics" && e.mine)
  && cat.some((e) => e.key === "song:my-1:main" && e.mine) && cat.some((e) => e.kind === "exercise"));
check("film cards without notation are not listed", !cat.some((e) => e.id.startsWith("film-")));
check("filter: mine", filterCatalog(cat, { type: "mine" }).every((e) => e.mine) && filterCatalog(cat, { type: "mine" }).length === 2);
check("filter: exercises by level", filterCatalog(cat, { type: "exercises", category: "beginner" }).every((e) => e.kind === "exercise" && e.level === "beginner"));
check("filter: search", filterCatalog(cat, { q: "twinkle" }).length === 2);
check("filter: taal + difficulty", filterCatalog(cat, { taal: "keherwa", difficulty: 1 }).every((e) => e.taal === "keherwa" && e.difficulty <= 1));
const yaman = cat.find((e) => e.raag === "yaman");
check("filter: raag", !!yaman && filterCatalog(cat, { raag: "yaman" }).every((e) => e.raag === "yaman"));
check("resolveItem: song version", resolveItem({ kind: "song", id: "song-twinkle", v: "ver-x" }, state)?.version === "With lyrics");
check("resolveItem: missing song → null", resolveItem({ kind: "song", id: "gone" }, state) === null);
check("resolveItem: deleted version is flagged", resolveItem({ kind: "song", id: "song-twinkle", v: "ver-gone" }, state)?.missingVersion === true);
check("resolveItem: exercise", resolveItem({ kind: "exercise", id: "ex-saral" }, state)?.kind === "exercise");

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log("IMPOSITION PASS");
