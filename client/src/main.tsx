import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./styles/motion.css";
import "./styles/component-motion.css";
import "./styles/page-motion.css";
import { startPwa } from "./lib/pwa";

// Smooth intro on first load only. Route changes end it (see page-motion.tsx);
// the timer is a fallback so late-loading content never animates in later.
document.documentElement.dataset.intro = "play";
window.setTimeout(() => { delete document.documentElement.dataset.intro; }, 6000);

startPwa();
createRoot(document.getElementById("root")!).render(<App />);
