import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./styles/motion.css";
import "./styles/component-motion.css";
import "./styles/page-motion.css";

createRoot(document.getElementById("root")!).render(<App />);
