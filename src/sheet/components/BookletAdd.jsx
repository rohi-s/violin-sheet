// "＋ Booklet" on song and exercise pages: put this piece into one of your
// saved songbooks (lib/booklets.js — the same shelf the print builder uses).

import React, { useEffect, useState } from "react";
import { loadShelf, saveShelf, newBook, addBook, patchBook, hasItem, toggleItem, uniqueTitle } from "../lib/booklets.js";
import { go } from "../lib/session.js";
import { Icon, Sheet, toast } from "./ui.jsx";

const store = () => (typeof localStorage === "undefined" ? null : localStorage);

/** item: { kind: "song", id, v? } | { kind: "exercise", id } */
export function BookletButton({ item, title, open: openProp, onClose, bare = false }) {
  const controlled = openProp !== undefined;
  const [openState, setOpenState] = useState(false);
  const open = controlled ? openProp : openState;
  const setOpen = (v) => { if (controlled) { if (!v) onClose?.(); } else setOpenState(v); };
  const [shelf, setShelfState] = useState(null);
  const setShelf = (next) => { setShelfState(next); saveShelf(store(), next); };
  const show = () => { setShelfState(loadShelf(store())); setOpen(true); };
  // controlled (opened from a menu): load the shelf when it opens
  useEffect(() => { if (controlled && openProp) setShelfState(loadShelf(store())); }, [controlled, openProp]);
  const toggle = (b) => {
    const was = hasItem(b.items, item);
    setShelf({ ...patchBook(shelf, b.id, { items: toggleItem(b.items, item) }), current: b.id });
    toast(was ? `Removed from “${b.title}”` : `Added to “${b.title}”`, was ? undefined : { label: "Open", run: () => go(`print/book/${b.id}`) });
  };
  const create = () => {
    const b = newBook(uniqueTitle(shelf), [item]);
    setShelf(addBook(shelf, b));
    toast(`New booklet “${b.title}”`, { label: "Open", run: () => go(`print/book/${b.id}`) });
  };
  return (
    <>
      {!bare && <button className="btn small" onClick={show} title="Add to a printable booklet"><Icon name="book" size={15} /> Booklet</button>}
      <Sheet open={open} onClose={() => setOpen(false)} title="Add to a booklet">
        {shelf && (
          <div className="stack-sm">
            <div className="small muted">Collect {title ? <b>{title}</b> : "this piece"} into a songbook with a cover and contents — printed as a folded A5 (or half-letter/legal) booklet, or as plain pages.</div>
            {shelf.books.map((b) => {
              const inIt = hasItem(b.items, item);
              return (
                <div key={b.id} className="row between" style={{ gap: 8, padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                  <button className="row grow" onClick={() => toggle(b)} style={{ gap: 10, background: "none", border: 0, color: "inherit", font: "inherit", cursor: "pointer", textAlign: "left", padding: 0 }}>
                    <span className={`mini-check ${inIt ? "on" : ""}`} aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 7, display: "grid", placeItems: "center", border: "2px solid var(--line-2)", background: inIt ? "var(--good)" : "transparent", color: "#fff" }}>{inIt && <Icon name="check" size={13} />}</span>
                    <span className="grow"><b>{b.title || "Untitled booklet"}</b><br /><span className="small muted">{b.items.length} piece{b.items.length === 1 ? "" : "s"}</span></span>
                  </button>
                  <button className="btn small ghost" onClick={() => { setOpen(false); go(`print/book/${b.id}`); }}>Open</button>
                </div>
              );
            })}
            <button className="btn small" onClick={create}><Icon name="plus" size={14} /> New booklet with this piece</button>
          </div>
        )}
      </Sheet>
    </>
  );
}
