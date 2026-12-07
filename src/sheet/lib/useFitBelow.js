// Wide screens: give a row of panels exactly the window height left under the page head, so the page
// itself never scrolls — each panel scrolls on its own (user, 2026-11-24, print page: "why does the
// entire screen need scrolling when the child already scrolls?"). Used by the print and booklet pages;
// CSS for `.fit` lives in sheet.css / print.css.
import { useLayoutEffect, useRef, useState } from "react";

const px = (v) => parseFloat(v) || 0;

/** Height the document still needs below `el`: following in-flow siblings, bottom margins and paddings of the ancestors. */
function spaceBelow(el) {
  let sum = 0;
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    sum += px(getComputedStyle(n).marginBottom);
    for (let sib = n.nextElementSibling; sib; sib = sib.nextElementSibling) {
      const cs = getComputedStyle(sib);
      if (cs.display === "none" || cs.position === "fixed" || cs.position === "absolute") continue;
      sum += sib.getBoundingClientRect().height + px(cs.marginTop) + px(cs.marginBottom);
    }
    const p = n.parentElement;
    if (p && p !== document.body) { const ps = getComputedStyle(p); sum += px(ps.paddingBottom) + px(ps.borderBottomWidth); }
  }
  return sum;
}

/** → [ref, height | null]. null below `minWidth` or when the window is too short (then the page scrolls as usual).
 *  `key`: change it when the measured element is swapped for another (e.g. Pages ⇄ Booklet). */
export function useFitBelow({ minWidth = 1100, minHeight = 420, key } = {}) {
  const ref = useRef(null);
  const [h, setH] = useState(null);
  const fudge = useRef(0); // overflow the walk couldn't account for, learned once per window size
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return undefined;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (window.innerWidth < minWidth) { setH(null); return; }
        const top = el.getBoundingClientRect().top + window.scrollY;
        let next = Math.floor(window.innerHeight - top - spaceBelow(el)) - fudge.current;
        // once our height is applied, whatever still overflows (margins the walk can't see) comes off too
        const over = document.documentElement.scrollHeight - window.innerHeight;
        // (a big overflow isn't a stray margin — something else is tall; then don't chase it)
        if (over > 0 && over < 150 && Math.abs(el.getBoundingClientRect().height - next) < 2) { fudge.current += over; next -= over; }
        setH(next >= minHeight ? next : null);
      });
    };
    const onResize = () => { fudge.current = 0; measure(); };
    measure();
    window.addEventListener("resize", onResize);
    // side panels / focus mode change the top bar; fonts and wrapping change the page head
    const mo = new MutationObserver(measure);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && el.parentElement) ro.observe(el.parentElement);
    // the page's entrance slide moves it while it runs — measure again once it has settled
    const page = el.closest(".page");
    page?.addEventListener("animationend", measure);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); mo.disconnect(); ro?.disconnect(); page?.removeEventListener("animationend", measure); };
  }, [minWidth, minHeight, key]);
  return [ref, h];
}
