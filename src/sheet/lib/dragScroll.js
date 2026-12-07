// Mouse users can't swipe: let them drag sideways-scrolling rows (chip rows,
// segmented controls, card rails) like on a phone. A drag of more than a few
// pixels scrolls the row and swallows the click it would otherwise end in, so
// letting go over a chip doesn't select it. Touch and pen keep native scrolling.

const SEL = ".chip-row, .hscroll, .seg, [data-drag-scroll]";
const overflowing = (el) => el.scrollWidth > el.clientWidth + 2;

let installed = false;

export function installDragScroll() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  let drag = null;

  // a "grab" cursor only where there's actually something to drag
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = e.target.closest?.(SEL);
    if (el) el.classList.toggle("can-drag", overflowing(el));
  }, { passive: true });

  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = e.target.closest?.(SEL);
    if (!el || !overflowing(el) || e.target.closest("input, textarea, select")) return;
    drag = { el, id: e.pointerId, x: e.clientX, left: el.scrollLeft, moved: false };
  }, true);

  document.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      drag.moved = true;
      drag.el.classList.add("drag-scrolling");
    }
    drag.el.scrollLeft = drag.left - dx;
    e.preventDefault();
  }, true);

  const end = (e) => {
    if (!drag || (e.pointerId != null && e.pointerId !== drag.id)) return;
    const d = drag;
    drag = null;
    d.el.classList.remove("drag-scrolling");
    if (!d.moved) return;
    const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
  };
  document.addEventListener("pointerup", end, true);
  document.addEventListener("pointercancel", end, true);
}
