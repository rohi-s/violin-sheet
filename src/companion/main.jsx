import React from "react";
import ReactDOM from "react-dom/client";
import "../sheet/sheet.css";
import "./companion.css";
import Companion from "./Companion.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Companion />
  </React.StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
