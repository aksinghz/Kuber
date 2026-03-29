import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

(function applyInitialTheme() {
  const mode = localStorage.getItem("kuber_theme_mode") ?? "auto";
  let resolved: "light" | "dark";
  if (mode === "dark") {
    resolved = "dark";
  } else if (mode === "light") {
    resolved = "light";
  } else {
    const hour = new Date().getHours();
    resolved = hour >= 6 && hour < 18 ? "light" : "dark";
  }
  if (resolved === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
})();

createRoot(document.getElementById("root")!).render(<App />);
