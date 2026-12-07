import React, { useEffect, useRef, useState } from "react";
import { useStore, setSetting, exportProgress, importProgress, resetProgress } from "../lib/store.js";
import { storageInfo, requestPersist } from "../lib/recordings.js";
import { swaraToWestern } from "../lib/notation.js";
import { Sheet, Seg, Stepper, Icon, toast } from "./ui.jsx";
import { SaPicker } from "./Songs.jsx";
import { SyncPanel } from "./Sync.jsx";
import { VolumeSlider, VolumeNote } from "./Volume.jsx";

export function SettingsSheet({ open, onClose }) {
  const s = useStore();
  const st = s.settings;
  const [info, setInfo] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef(null);
  useEffect(() => { if (open) storageInfo().then(setInfo); }, [open]);

  const download = () => {
    const blob = new Blob([exportProgress()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `violin-sheet-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Backup downloaded");
  };

  const restore = async (file) => {
    if (!file) return;
    try {
      importProgress(await file.text());
      toast("Progress restored ✓");
    } catch (e) {
      toast(`Couldn't restore: ${e.message}`);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Settings">
      <div className="stack">
        <div className="card flat stack-sm">
          <div className="row between">
            <div><div className="set-title"><Icon name="tanpura" size={17} />Your Sa</div><div className="small muted">Tonic for exercises, fingerboard and tanpura</div></div>
            <SaPicker value={st.saName} onChange={(v) => setSetting("saName", v)} />
          </div>
          <div className="small muted">S R G m P D N = {[0, 2, 4, 5, 7, 9, 11].map((i) => swaraToWestern(i, 0, st.saName)).join(" ")}</div>
        </div>

        <div className="card flat stack-sm">
          <div className="set-title"><Icon name="volume" size={17} />App volume</div>
          <VolumeSlider />
          <VolumeNote />
        </div>

        <div className="card flat stack-sm">
          <div className="row between wrap"><span className="set-title"><Icon name="violin" size={17} />Violin tuning</span>
            <Seg value={st.tuning} onChange={(v) => setSetting("tuning", v)} options={[["western", "G D A E"], ["indian", "Pa Sa Pa Sa"]]} /></div>
          <div className="row between wrap"><span className="set-title"><Icon name="score" size={17} />Notation</span>
            <Seg value={st.notation} onChange={(v) => setSetting("notation", v)} options={[["sargam", "Sargam"], ["both", "Both"], ["western", "Western"]]} /></div>
          <div className="row between wrap"><span className="set-title"><Icon name="contrast" size={17} />Theme</span>
            <Seg value={st.theme} onChange={(v) => setSetting("theme", v)} options={[["auto", "Auto"], ["dark", "Dark"], ["light", "Light"]]} /></div>
          <div className="row between wrap"><span className="set-title"><Icon name="target" size={17} />Daily goal</span>
            <Stepper value={st.goalMin} onChange={(v) => setSetting("goalMin", v)} step={5} min={5} max={240} unit="min" /></div>
        </div>

        <div className="card flat stack-sm">
          <div className="set-title"><Icon name="sync" size={17} />Sync & devices</div>
          <SyncPanel />
        </div>

        <div className="card flat stack-sm">
          <div className="set-title"><Icon name="archive" size={17} />Backup</div>
          <div className="small muted">Progress syncs between your devices through the hub (Sync & devices). A backup file is an extra copy you control.</div>
          <div className="row wrap">
            <button className="btn small" onClick={download}><Icon name="download" size={15} /> Download backup</button>
            <button className="btn small" onClick={() => fileRef.current?.click()}><Icon name="upload" size={15} /> Restore</button>
            <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={(e) => restore(e.target.files?.[0])} />
          </div>
          {info && (
            <div className="small muted">
              Storage: {(info.usage / 1e6).toFixed(1)} MB used · {info.persisted ? "protected ✓" : <button className="chip" onClick={async () => { await requestPersist(); setInfo(await storageInfo()); }}>Protect from clean-up</button>}
            </div>
          )}
        </div>

        <button className="btn danger small" onClick={() => {
          if (!confirmReset) { setConfirmReset(true); setTimeout(() => setConfirmReset(false), 3000); return; }
          resetProgress();
          setConfirmReset(false);
          toast("Progress reset");
        }}>
          <Icon name="trash" size={15} /> {confirmReset ? "Tap again — clears ticks, BPMs and notes on every synced device" : "Reset progress"}
        </button>
        <div className="small muted" style={{ textAlign: "center" }}>Violin Sheet · works offline once installed · your progress, recordings and photos stay on your own devices and home server — nothing goes to the internet</div>
      </div>
    </Sheet>
  );
}
