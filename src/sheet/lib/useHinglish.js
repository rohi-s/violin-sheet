// The Hinglish overlays (data/hinglish/) are a separate chunk, fetched only once someone switches a
// lesson or chapter to Hinglish (settings.lang === "hi"; synced, so the choice follows to the phone).
import { useEffect, useState } from "react";

let HI = null;
let pending = null;

export function loadHinglish() {
  pending ||= import("../data/hinglish/index.js").then((m) => (HI = m.HI)).catch((e) => { pending = null; throw e; });
  return pending;
}

/** The overlay map when `on`, null otherwise (and while it loads — the page shows English meanwhile). */
export function useHinglish(on) {
  const [hi, setHi] = useState(HI);
  useEffect(() => {
    if (!on || hi) return undefined;
    let live = true;
    loadHinglish().then((m) => { if (live) setHi(m); }, () => {});
    return () => { live = false; };
  }, [on, hi]);
  return on ? hi : null;
}
