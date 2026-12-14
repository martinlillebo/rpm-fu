import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|html|css|json)$/.test(name)) out.push(p);
  }
}

describe("font subset", () => {
  it("covers every character used in src/ and index.html (run `npm run fonts` if this fails)", () => {
    const covered = new Set(readFileSync(join(ROOT, "public/fonts/charset.txt"), "utf8"));
    const files: string[] = [join(ROOT, "index.html")];
    walk(join(ROOT, "src"), files);
    const missing = new Set<string>();
    for (const f of files) {
      for (const ch of readFileSync(f, "utf8")) {
        const cp = ch.codePointAt(0)!;
        if (cp >= 0x20 && cp !== 0xfeff && !covered.has(ch)) missing.add(ch);
      }
    }
    expect([...missing].join("")).toBe("");
  });
});
