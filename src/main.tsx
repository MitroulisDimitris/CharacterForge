import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { FeedbackWidget } from "./components/Feedback";
import { DiceProvider } from "./components/Dice";
import "./fonts.css";
import "./styles/index.css";
import { startTrail } from "./trail";
import { startTouch } from "./alive";
import { startHover } from "./hover";
import { reloadOnStaleChunk } from "./lazy";
import { applyUiSize, readUiSize } from "./uiSize";
import { applyLook } from "./look";

applyLook();
applyUiSize(readUiSize(), false);
startTrail();
startTouch();
startHover();
reloadOnStaleChunk();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DiceProvider>
      <App />
      <FeedbackWidget />
    </DiceProvider>
  </StrictMode>,
);
