import React from "react";
import ReactDOM from "react-dom/client";
import "./sheet.css";
import SheetApp from "./SheetApp.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <SheetApp />
  </React.StrictMode>,
);

// Dev-only demo data for visual checks (never bundled into production builds).
if (import.meta.env.DEV && new URLSearchParams(location.search).has("seed")) import("./dev/seed.js");

// Offline support in production builds only (a dev-mode service worker would
// cache stale modules and fight hot reload).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
