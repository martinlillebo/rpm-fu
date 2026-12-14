// Subsets the OFL fonts in fonts-src/ to the characters the game uses and writes woff2 to public/fonts/.
// Needs fonttools + brotli: `python3 -m pip install --user fonttools brotli`.
// Re-run (`npm run fonts`) whenever on-screen text or content changes.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const SCAN_DIRS = ["src"];
const SCAN_FILES = ["index.html"];
const SCAN_EXT = /\.(ts|html|css|json)$/;

/** Always included so dynamic text (scores, romaji, typed commands) never falls back. */
const ALWAYS = (() => {
  let s = "";
  for (let c = 0x20; c <= 0x7e; c++) s += String.fromCodePoint(c);
  return s + "āēīōūĀĒĪŌŪ×·—–‘’“”…←→↑↓○";
})();

/** JetBrains Mono: Basic Latin, Latin-1, Latin Extended-A, punctuation, arrows, box drawing, blocks. */
const MONO_UNICODES = "U+0020-007E,U+00A0-017F,U+2010-2027,U+2030-203A,U+2190-2195,U+2500-259F";

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (SCAN_EXT.test(name)) out.push(p);
  }
}

function collectText(): string {
  const files: string[] = [];
  for (const d of SCAN_DIRS) walk(join(ROOT, d), files);
  for (const f of SCAN_FILES) files.push(join(ROOT, f));
  const chars = new Set<string>(ALWAYS);
  for (const f of files) {
    for (const ch of readFileSync(f, "utf8")) {
      const cp = ch.codePointAt(0)!;
      if (cp >= 0x20 && cp !== 0xfeff) chars.add(ch);
    }
  }
  console.log(`Scanned ${files.length} files: ${chars.size} distinct characters`);
  return [...chars].sort().join("");
}

function subset(input: string, output: string, args: string[]): void {
  execFileSync(
    "python3",
    ["-m", "fontTools.subset", join(ROOT, input), `--output-file=${join(ROOT, output)}`, "--flavor=woff2", "--layout-features=*", "--no-hinting", "--desubroutinize", ...args],
    { stdio: "inherit" },
  );
  console.log(`${relative(ROOT, join(ROOT, output))}: ${(statSync(join(ROOT, output)).size / 1024).toFixed(1)} KiB`);
}

const text = collectText();
// Manifest read by src/fonts.test.ts so CI fails when new text isn't covered by the subset.
writeFileSync(join(ROOT, "public/fonts/charset.txt"), text);
const tmp = mkdtempSync(join(tmpdir(), "rpm-fu-fonts-"));
const textFile = join(tmp, "chars.txt");
writeFileSync(textFile, text);
mkdirSync(join(ROOT, "public/fonts"), { recursive: true });

try {
  subset("fonts-src/delagothicone/DelaGothicOne-Regular.ttf", "public/fonts/DelaGothicOne-subset.woff2", [`--text-file=${textFile}`]);
  subset("fonts-src/jetbrainsmono/JetBrainsMono[wght].ttf", "public/fonts/JetBrainsMono-subset.woff2", [`--unicodes=${MONO_UNICODES}`, `--text-file=${textFile}`]);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
