import type { Incident } from "./types.ts";

// Each step is a Boss Challenge; the content check proves every step like any other Challenge.
export const INCIDENTS: Incident[] = [
  {
    id: "intruder-0300",
    name: "The 03:00 intruder",
    nameJa: "午前三時の侵入者",
    romaji: "gozen sanji no shinnyūsha",
    steps: ["history-boss-installtime", "scripts-boss-intruder-post", "verify-boss-mode"],
  },
  {
    id: "doorstep-scroll",
    name: "The doorstep scroll",
    nameJa: "玄関の巻物",
    romaji: "genkan no makimono",
    steps: ["header-boss-builder", "scripts-boss-pre", "deps-boss-conflicts"],
  },
  {
    id: "missing-stars",
    name: "The missing stars",
    nameJa: "消えた星",
    romaji: "kieta hoshi",
    steps: ["verify-boss-missing", "contents-boss-missing-owner", "deps-boss-whatrequires"],
  },
];
