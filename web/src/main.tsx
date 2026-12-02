// import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { applyTheme } from "./theme";

// Apply active design theme (Design 2 Green by default) before initial render
applyTheme();

createRoot(document.getElementById("root")!).render(
    // <StrictMode>
    <App />
    // </StrictMode>
);