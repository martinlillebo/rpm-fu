import { readFileSync } from "node:fs";
import { CHALLENGES } from "../src/content/challenges.ts";
import { checkContent } from "../src/content/check.ts";
import { EXAMPLES } from "../src/content/examples.ts";
import type { CaptureFile } from "../src/content/types.ts";

const file = JSON.parse(readFileSync(new URL("../src/content/captures.json", import.meta.url), "utf8")) as CaptureFile;
const errors = checkContent(CHALLENGES, file, EXAMPLES);

const byTopic = new Map<string, number>();
for (const c of CHALLENGES) byTopic.set(c.topic, (byTopic.get(c.topic) ?? 0) + 1);
console.log(`${CHALLENGES.length} Challenges: ${[...byTopic].map(([t, n]) => `${t} ${n}`).join(", ")}`);

if (errors.length) {
  console.error(`${errors.length} content problem(s):\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}
console.log("Content OK: every Challenge holds on Fedora (dnf5/rpm 6) and AlmaLinux (dnf4/rpm 4).");
