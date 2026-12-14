import "./styles.css";
import { App } from "./ui/app.ts";

const root = document.getElementById("app")!;
const canvas = document.getElementById("fx") as HTMLCanvasElement;
const splash = document.getElementById("splash")!;
const toast = document.getElementById("toast")!;

new App(root, canvas, splash, toast);
