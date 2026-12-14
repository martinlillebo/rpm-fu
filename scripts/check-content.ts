import { readFileSync } from "node:fs";
import { CHALLENGES } from "../src/content/challenges.ts";
import { checkContent } from "../src/content/check.ts";
import { checkDiagnoses, checkSchools } from "../src/content/checkModes.ts";
import { DIAGNOSES } from "../src/content/diagnoses.ts";
import { SCHOOLS } from "../src/content/schools.ts";
import { EXAMPLES } from "../src/content/examples.ts";
import type { CaptureFile } from "../src/content/types.ts";

// Optional path argument or RPMFU_CAPTURES_OUT lets the drift alarm check an alternate capture run.
const path = process.argv[2] || process.env.RPMFU_CAPTURES_OUT || new URL("../src/content/captures.json", import.meta.url);
const file = JSON.parse(readFileSync(path, "utf8")) as CaptureFile;
console.log(`Captures: ${typeof path === "string" ? path : "src/content/captures.json"} (${file.images.fedora}, ${file.images.alma})`);
const errors = [...checkContent(CHALLENGES, file, EXAMPLES), ...checkDiagnoses(DIAGNOSES, file), ...checkSchools(SCHOOLS, file)];

const byTopic = new Map<string, number>();
for (const c of CHALLENGES) byTopic.set(c.topic, (byTopic.get(c.topic) ?? 0) + 1);
console.log(`${CHALLENGES.length} Challenges: ${[...byTopic].map(([t, n]) => `${t} ${n}`).join(", ")}`);

if (errors.length) {
  console.error(`${errors.length} content problem(s):\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}
console.log(`${DIAGNOSES.length} Diagnoses, ${SCHOOLS.length} Two schools Challenges (each a proven difference).`);
console.log("Content OK: every Challenge holds on Fedora (dnf5/rpm 6) and AlmaLinux (dnf4/rpm 4).");
