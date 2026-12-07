// Hub sync UI shared by the main app and the phone companion.
import React, { useEffect, useState } from "react";
import { syncNow, useHubStatus, describeHub, getHubConfig, setHubConfig, AUTO_DOWNLOAD } from "../lib/hub.js";
import { freeUpSpace, storageInfo } from "../lib/recordings.js";
import { Icon, Sheet, Seg, toast } from "./ui.jsx";

export function HubChip({ onOpen }) {
  const h = useHubStatus();
  const tone = h.state === "ok" ? "ok" : ["syncing", "searching"].includes(h.state) ? "busy" : h.state === "off" || h.state === "idle" ? "off" : "warn";
  const short = h.state === "ok" ? "Synced" : h.state === "syncing" ? (h.progress ? `${h.progress.done}/${h.progress.total}` : "Syncing") : h.state === "searching" ? "Looking…"
    : h.state === "off" ? "Sync off" : h.state === "unpaired" ? "Pair" : h.state === "idle" ? "Sync" : h.pending ? `${h.pending} waiting` : "Offline";
  return (
    <button className={`hub-chip ${tone}`} onClick={onOpen} title={describeHub(h)} aria-label={describeHub(h)}>
      <span className="dot" /> {short}
    </button>
  );
}

/** Status, how-to and settings. `phone`: wording for the companion vs the laptop app. */
export function SyncPanel({ phone = false }) {
  const h = useHubStatus();
  const cfg = getHubConfig();
  const [custom, setCustom] = useState(cfg.custom);
  const [key, setKey] = useState(cfg.key);
  const [info, setInfo] = useState(null);
  useEffect(() => { setCustom(getHubConfig().custom); setKey(getHubConfig().key); }, [h.state]);
  useEffect(() => {
    if (phone || typeof fetch === "undefined") return;
    fetch("/api/hub/info", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.app && setInfo(j)).catch(() => {});
  }, [phone, h.lastSync]);

  return (
    <div className="stack-sm">
      <div className={`callout ${h.state === "ok" ? "tip" : h.state === "off" || h.state === "idle" ? "" : "warn"}`} style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <Icon name="sync" size={16} /> <span className="grow">{describeHub(h)}</span>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn primary grow" onClick={() => syncNow()} disabled={!cfg.enabled}><Icon name="sync" size={16} /> Sync now</button>
        <button className="btn" onClick={() => setHubConfig({ enabled: !cfg.enabled })}>{cfg.enabled ? "Turn off" : "Turn on"}</button>
      </div>
      {phone ? (
        <div className="small muted" style={{ lineHeight: 1.6 }}>
          Everything is saved on this phone first, so nothing is lost when the hub is out of reach; progress, takes and photos sync by themselves whenever it's reachable{h.hubName ? ` (${h.hubName})` : ""}.
          <br />• <b>USB:</b> on the laptop run <code>npm run hub</code>, plug in, then <code>adb reverse tcp:5173 tcp:5173</code>. Connecting this way also pairs the phone.
          <br />• <b>Wi-Fi:</b> once paired, the phone remembers the hub's addresses{cfg.urls.length ? ` (${cfg.urls.join(", ")})` : ""} and uses it when the cable is out (the laptop firewall must allow port 5173).
        </div>
      ) : (
        <div className="small muted" style={{ lineHeight: 1.6 }}>
          Progress (ticks, BPMs, practice time, notes, settings), takes and photos sync between all your devices through the hub{info?.name ? <> on <b>{info.name}</b></> : h.hubName ? <> on <b>{h.hubName}</b></> : ""}.
          <br />• <b>Any computer at home:</b> open <code>http://orbit-hub.local:5173</code> in a browser{(info?.key || cfg.key) ? <> and pair it once with <code>http://orbit-hub.local:5173/#pair={info?.key || cfg.key}</code></> : " and pair it once"}.
          <br />• <b>Phone:</b> the Violin Sheet app (Tailscale on), or the hub's Tailscale address <code>{typeof location !== "undefined" && location.protocol === "https:" ? location.origin : "https://<hub>.<tailnet>.ts.net"}</code>.
        </div>
      )}
      <DeviceStorage />
      <details open={h.state === "unpaired"}>
        <summary className="small muted" style={{ cursor: "pointer" }}>{h.state === "unpaired" ? "Pair this copy" : "Advanced"}</summary>
        <div className="stack-sm" style={{ marginTop: 8 }}>
          <label className="field">Hub address (optional)
            <input type="text" inputMode="url" placeholder="http://192.168.1.20:5173" value={custom} onChange={(e) => setCustom(e.target.value)} />
          </label>
          <label className="field">Pairing key
            <input type="text" placeholder="learned automatically over USB" value={key} onChange={(e) => setKey(e.target.value.trim())} />
          </label>
          <button className="btn" onClick={() => { setHubConfig({ custom: custom.trim(), key }); toast("Saved — syncing"); }}>Save</button>
        </div>
      </details>
    </div>
  );
}

/** What this device keeps a copy of, and a button to give space back. */
function DeviceStorage() {
  const cfg = getHubConfig();
  const [auto, setAuto] = useState(cfg.autoDownload || "light");
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { storageInfo().then(setInfo); }, []);
  const free = async (filter, label) => {
    setBusy(true);
    try {
      const { n, bytes } = await freeUpSpace(filter);
      toast(n ? `Freed ${(bytes / 1e6).toFixed(1)} MB — ${n} ${label} stay on your hub` : "Nothing to free — only files already safe on the hub are removed");
      setInfo(await storageInfo());
    } finally { setBusy(false); }
  };
  return (
    <div className="stack-sm" style={{ marginTop: 4 }}>
      <span className="field-label">Keep on this device</span>
      <Seg value={auto} onChange={(v) => { setAuto(v); setHubConfig({ autoDownload: v }); }} options={AUTO_DOWNLOAD} />
      <div className="small muted">Everything else shows on the timeline with its thumbnail and downloads when you open it.{info ? ` Using ${(info.usage / 1e6).toFixed(0)} MB here.` : ""}</div>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn small" disabled={busy} onClick={() => free((m) => m.kind === "video", "videos")}>Free up space: videos</button>
        <button className="btn small ghost" disabled={busy} onClick={() => free(() => true, "items")}>Remove all downloaded copies</button>
      </div>
    </div>
  );
}

export function SyncSheet({ open, onClose, phone }) {
  return (
    <Sheet open={open} onClose={onClose} title={phone ? "Sync" : "Sync & devices"}>
      <SyncPanel phone={phone} />
    </Sheet>
  );
}

/** `#pair=<key>` in the URL (from the hub's Wi-Fi link) pairs this device. */
export function consumePairingHash() {
  if (typeof location === "undefined") return;
  const m = /pair=([a-f0-9]{8,64})/i.exec(location.hash || "");
  if (!m) return;
  setHubConfig({ key: m[1] });
  history.replaceState(null, "", location.pathname + location.search);
  toast("Paired with your hub");
}
