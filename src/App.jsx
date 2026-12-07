import React, { useState } from "react";
import "./App.css";
import LiveMode from "./components/LiveMode";
import UploadMode from "./components/UploadMode";
import HistoryMode from "./components/HistoryMode";
import { MODE_DEFAULTS } from "./audio/onset";
import { noteToHz } from "./components/fields";

const DEFAULT_SETTINGS = {
  taalId: "teentaal",
  bpm: 90,
  laya: 1,              // notes per matra: 1 thah, 2 dugun, 4 chaugun
  sound: "tabla",       // "tabla" | "click" | "off"
  saNote: "D",
  saOctave: 4,
  drone: false,
  mode: "melodic",      // "melodic" | "clap"
  multiplier: MODE_DEFAULTS.melodic,
  ragaId: "none",       // varjit-swara flagging
  autoBpm: true,        // clip analysis: detect tempo from the playing
};

const SETTINGS_KEY = "riyaz.settings.v1";

function loadSettings() {
  if (typeof localStorage === "undefined") return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [tab, setTab] = useState("live");
  const [focus, setFocus] = useState(false); // live practice running → minimal chrome
  const [settings, setSettings] = useState(loadSettings);
  React.useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* blocked */ }
  }, [settings]);
  const set = (k, v) => setSettings((s) => ({ ...s, [k]: v }));
  const saHz = noteToHz(settings.saNote, settings.saOctave);

  return (
    <div className={`app ${focus ? "focus" : ""}`}>
      {!focus && (
        <>
          <div className="header">
            <h1>Riyaz</h1>
            <p>taal &amp; sur practice — live theka, mistake reports</p>
          </div>

          <div className="tabs">
            <button className={`tab ${tab === "live" ? "active" : ""}`} onClick={() => setTab("live")}>
              🎻 Practice
            </button>
            <button className={`tab ${tab === "upload" ? "active" : ""}`} onClick={() => setTab("upload")}>
              📼 Record &amp; Analyze
            </button>
            <button className={`tab ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>
              📈 History
            </button>
          </div>
        </>
      )}

      {tab === "live" && <LiveMode settings={settings} set={set} saHz={saHz} onFocusChange={setFocus} />}
      {tab === "upload" && <UploadMode settings={settings} set={set} saHz={saHz} />}
      {tab === "history" && <HistoryMode />}
    </div>
  );
}
