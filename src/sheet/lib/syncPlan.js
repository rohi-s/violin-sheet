// Pure sync planner: given this device's media metadata (including deletion
// tombstones) and the hub's list, decide what to send and what to fetch.
// Rule: per item, the newer `updatedAt` wins; a deletion is just a newer
// version of the item, so it propagates like any other edit.

const ver = (m) => m.updatedAt ?? m.createdAt ?? 0;

/**
 * @returns {{ upload: object[], pushMeta: object[], download: object[], pullMeta: object[], inSync: object[], pending: number }}
 *   upload   — local items whose media the hub lacks (send blob, then meta)
 *   pushMeta — local edits/deletions newer than the hub's copy (send meta)
 *   download — hub items this device has never seen (fetch blob + meta)
 *   pullMeta — hub versions newer than ours (apply; a tombstone deletes here)
 *   inSync   — same version on both sides
 *   pending  — visible local items not yet on the hub in their latest form
 */
export function planSync(local, hub) {
  const H = new Map(hub.map((m) => [m.id, m]));
  const L = new Set();
  const out = { upload: [], pushMeta: [], download: [], pullMeta: [], inSync: [], pending: 0 };
  for (const l of local) {
    L.add(l.id);
    const h = H.get(l.id);
    if (!h) { if (!l.deleted) out.upload.push(l); continue; }
    const lv = ver(l);
    const hv = ver(h);
    if (lv > hv) (l.deleted || h.hasBlob ? out.pushMeta : out.upload).push(l);
    else if (hv > lv) out.pullMeta.push(h);
    else if (!l.deleted && !h.deleted && !h.hasBlob) out.upload.push(l);
    else out.inSync.push(l);
  }
  for (const h of hub) if (!L.has(h.id) && !h.deleted && h.hasBlob) out.download.push(h);
  out.pending = out.upload.length + out.pushMeta.filter((m) => !m.deleted).length;
  return out;
}

/** Items this device still has to send, judged offline from the local `syncedAt` stamp. */
export const localPending = (local) => local.filter((m) => !m.deleted && !(m.syncedAt >= ver(m))).length;
