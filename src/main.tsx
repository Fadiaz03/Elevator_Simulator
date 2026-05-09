import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/globals.css";
import { attachAudioUnlock } from "./three/audio";

// Web Audio butuh user gesture untuk start. Pasang one-shot listener.
attachAudioUnlock();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
