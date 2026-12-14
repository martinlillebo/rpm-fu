import "./styles.css";
import { App } from "./ui/app.ts";

const root = document.getElementById("app")!;
const canvas = document.getElementById("fx") as HTMLCanvasElement;
const splash = document.getElementById("splash")!;
const toast = document.getElementById("toast")!;

new App(root, canvas, splash, toast);

// The page around #app does not scroll, so wheel input over the side margins
// is forwarded to whichever screen inside #app can scroll.
window.addEventListener(
  "wheel",
  (e) => {
    if (root.contains(e.target as Node)) return;
    const scroller = [...root.querySelectorAll<HTMLElement>("*")].find(
      (el) => el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY),
    );
    if (!scroller) return;
    e.preventDefault();
    scroller.scrollBy({ top: e.deltaY, left: e.deltaX });
  },
  { passive: false },
);
