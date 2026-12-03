// import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { applyTheme } from "./theme";

// Apply the active design theme before the first render.
applyTheme();

createRoot(document.getElementById("root")!).render(
    // <StrictMode>
    <App />
    // </StrictMode>
);