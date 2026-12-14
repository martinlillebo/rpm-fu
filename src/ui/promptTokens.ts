export type PromptToken = { kind: "text" | "code" | "blank"; text: string };

const COMMANDS = new Set(["rpm", "dnf", "repoquery"]);
const DNF_SUBCOMMANDS = new Set(["history", "repoquery", "provides", "info", "search", "list", "install", "remove", "upgrade", "repolist", "makecache"]);
/** Package names the content talks about: the Dojo packages (`dojo/specs`) and real ones named in prose. */
export const KNOWN_PACKAGES = new Set([
  "dark-scroll",
  "dojo-scroll",
  "katana",
  "kusarigama",
  "naginata",
  "tanto",
  "ninja-polish",
  "shuriken",
  "smoke-bomb",
  "training-dummy",
  "whetstone",
  "throwing-star",
  "short-blade",
  "polearm",
  "bash",
  "openssh-server",
  "glibc",
  "coreutils",
]);
const BLANK = /^_{3,}$/;
const POSSESSIVE = /['’]s$/;
const TRAILING_PUNCT = /[?!,.:;)]+$/;
const LEADING_PUNCT = /^[('"“]+/;

/** Does a single word (punctuation already stripped) look like part of a command line? */
export function looksLikeCode(word: string): boolean {
  if (!word || BLANK.test(word)) return false;
  if (COMMANDS.has(word) || KNOWN_PACKAGES.has(word)) return true;
  if (/^[-/%]/.test(word)) return true;
  if (word.includes("*")) return true;
  // A dot inside a word: file names, versions, NEVRA ("katana.conf", "3.1-4", "name-version-release.arch").
  return /\w\.\w/.test(word) || /^\.\w/.test(word);
}

/**
 * Splits a prompt or statement into text, code and "____" blank tokens.
 * A command before "→" (e.g. "rpm -q ____ katana → notes per release") is code as a whole;
 * elsewhere, code-looking words are picked out one by one and adjacent ones merged.
 */
export function tokenizePrompt(text: string): PromptToken[] {
  const out: Raw[] = [];
  const arrow = text.indexOf("→");
  const head = arrow >= 0 ? text.slice(0, arrow) : "";
  if (arrow >= 0 && COMMANDS.has(head.trim().split(/\s+/)[0] ?? "")) {
    const trimmed = head.trimEnd();
    for (const part of trimmed.split(/(_{3,})/)) {
      if (BLANK.test(part)) push(out, "blank", part);
      else if (part) push(out, "code", part);
    }
    push(out, "text", text.slice(trimmed.length));
    return finish(out);
  }

  const words = text.split(/(\s+)/);
  let afterDnf = false;
  for (const w of words) {
    if (/^\s+$/.test(w) || w === "") {
      // Whitespace joins neighbouring code into one span; decided when the next word arrives.
      if (w) push(out, "space", w);
      continue;
    }
    if (BLANK.test(w)) {
      push(out, "blank", w);
      afterDnf = false;
      continue;
    }
    const lead = w.match(LEADING_PUNCT)?.[0] ?? "";
    const rest = w.slice(lead.length);
    let trail = rest.match(TRAILING_PUNCT)?.[0] ?? "";
    let core = rest.slice(0, rest.length - trail.length);
    // Keep a trailing "." that belongs to the token (".rpm" never ends in "."), but not sentence punctuation.
    if (!core && trail) {
      core = rest;
      trail = "";
    }
    // "openssh-server's": the package is code, the possessive is prose.
    const owner = core.match(POSSESSIVE) && KNOWN_PACKAGES.has(core.slice(0, -2)) ? core.slice(0, -2) : null;
    if (owner) {
      trail = core.slice(-2) + trail;
      core = owner;
    }
    const isSubcommand = afterDnf && DNF_SUBCOMMANDS.has(core);
    afterDnf = core === "dnf";
    if (lead) push(out, "text", lead);
    push(out, isSubcommand || looksLikeCode(core) ? "code" : "text", core);
    if (trail) push(out, "text", trail);
  }
  return finish(out);
}

type Kind = PromptToken["kind"] | "space";
type Raw = { kind: Kind; text: string };

function push(out: Raw[], kind: Kind, text: string): void {
  if (!text) return;
  out.push({ kind, text });
}

/** Merge "code space code" into one code token; everything else whitespace becomes text. */
function finish(raw: Raw[]): PromptToken[] {
  const out: PromptToken[] = [];
  for (let i = 0; i < raw.length; i++) {
    const t = raw[i]!;
    let kind: PromptToken["kind"];
    if (t.kind === "space") {
      const prev = out[out.length - 1];
      const next = raw[i + 1];
      kind = prev?.kind === "code" && next?.kind === "code" ? "code" : "text";
    } else {
      kind = t.kind;
    }
    const last = out[out.length - 1];
    if (last && last.kind === kind && kind !== "blank") last.text += t.text;
    else out.push({ kind, text: t.text });
  }
  return out;
}
