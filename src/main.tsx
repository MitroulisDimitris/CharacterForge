import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { FeedbackWidget } from "./components/Feedback";
import { DiceProvider } from "./components/Dice";
import "./fonts.css";
import "./styles/index.css";
import { startTrail } from "./trail";
import { reloadOnStaleChunk } from "./lazy";
import { applyUiSize, readUiSize } from "./uiSize";

applyUiSize(readUiSize(), false);
startTrail();
reloadOnStaleChunk();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DiceProvider>
      <App />
      <FeedbackWidget />
    </DiceProvider>
  </StrictMode>,
);
