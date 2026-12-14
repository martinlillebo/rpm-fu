export type Topic =
  | "contents"
  | "header"
  | "changelog"
  | "dependencies"
  | "transaction-history"
  | "repository-metadata"
  | "scriptlets"
  | "verification"
  | "signatures";

/** Easiest first. A Run unlocks topics in this order. */
export const TOPIC_ORDER: readonly Topic[] = [
  "contents",
  "header",
  "changelog",
  "dependencies",
  "transaction-history",
  "repository-metadata",
  "scriptlets",
  "verification",
  "signatures",
];

export const TOPIC_LABEL: Record<Topic, { en: string; ja: string }> = {
  contents: { en: "Package contents", ja: "中身" },
  header: { en: "Header", ja: "名札" },
  changelog: { en: "Changelog", ja: "変更履歴" },
  dependencies: { en: "Dependencies", ja: "依存" },
  "transaction-history": { en: "Transaction history", ja: "操作履歴" },
  "repository-metadata": { en: "Repository metadata", ja: "倉庫" },
  scriptlets: { en: "Scriptlets", ja: "呪文" },
  verification: { en: "Verification", ja: "検証" },
  signatures: { en: "Signatures", ja: "署名" },
};

/**
 * Proof that a Challenge is true on both dnf4/rpm 4 and dnf5/rpm 6 (ADR 0001).
 * Every condition must hold for the Fedora AND the AlmaLinux Capture.
 */
export interface Evidence {
  capture: string;
  exitCode?: number;
  contains?: string[];
  notContains?: string[];
}

interface ChallengeBase {
  id: string;
  topic: Topic;
  /** 1 = easy (used for the first Challenges of a Run), 3 = hard, 4 = real distro packages (late in a Run). */
  tier: 1 | 2 | 3 | 4;
  /** The Technique being taught, e.g. "rpm -qf". */
  technique: string;
  /** One-line explanation shown in the Review scroll. */
  explanation: string;
  /** Optional one-line Enemy taunt. */
  taunt?: string;
  evidence: Evidence[];
  /**
   * Variant set: other captured versions of the same Challenge (different packages, order, missing name).
   * One version is picked at random per appearance; Technique collection and Weak spots still see one Challenge.
   * Each entry overrides fields of the base and must hold on its own (checked like any Challenge).
   */
  variants?: ChallengeVariant[];
}

/** Fields a variant may override. Evidence must be restated whenever the facts change. */
export interface ChallengeVariant {
  capture?: string;
  prompt?: string;
  statement?: string;
  truth?: boolean;
  answer?: string;
  decoys?: [string, string, string];
  accepts?: string[];
  explanation?: string;
  taunt?: string;
  evidence?: Evidence[];
}

/** Pick the command (or flag) that does the job. */
export interface WhichTechniqueChallenge extends ChallengeBase {
  format: "which-technique";
  prompt: string;
  answer: string;
  decoys: [string, string, string];
  /**
   * Typing Challenge (書道 shodō): commands accepted when typed. Each must equal the command of a Capture
   * with the same exit code on both distros. Short-flag order and spacing are normalised when matching.
   */
  accepts?: string[];
}

/** True/false. Swipe right = 真 (true), left = 嘘 (false). */
export interface SwipeChallenge extends ChallengeBase {
  format: "swipe";
  statement: string;
  truth: boolean;
}

/** Boss: interpret real rpm output. The output shown is the Capture (identical on both distros). */
export interface ScrollChallenge extends ChallengeBase {
  format: "scroll";
  capture: string;
  prompt: string;
  answer: string;
  decoys: [string, string, string];
}

export type Challenge = WhichTechniqueChallenge | SwipeChallenge | ScrollChallenge;

/** A Boss made of 2–3 linked Challenges investigating one event on the Dojo (事件 jiken). */
export interface Incident {
  id: string;
  name: string;
  nameJa: string;
  romaji?: string;
  /** Challenge ids, in investigation order. */
  steps: string[];
}

/** Captures shown in the Review scroll to demonstrate a Technique, with fuller output. */
export interface Example {
  technique: string;
  captures: string[];
  /** One short line explaining what the fuller output shows. */
  note: string;
}

/** What the UI renders for an Example. */
export interface ExampleView {
  technique: string;
  note: string;
  runs: {
    command: string;
    /** One entry when both distros print the same; otherwise one per distro, labelled. */
    outputs: { label: string | null; text: string; exitCode: number }[];
  }[];
}

export type Distro = "fedora" | "alma";

export interface CaptureResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface Capture {
  id: string;
  command: string;
  fedora: CaptureResult;
  alma: CaptureResult;
}

export type CaptureFile = {
  generatedAt: string;
  images: Record<Distro, string>;
  versions: Record<Distro, { rpm: string; dnf: string }>;
  captures: Record<string, Capture>;
};

/** Text limits from the design (see docs/design.md). */
export const LIMITS = {
  promptWords: 10,
  buttonChars: 28,
  scrollLines: 6,
  scrollCols: 40,
} as const;
