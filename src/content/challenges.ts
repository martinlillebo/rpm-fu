import type { Challenge } from "./types.ts";

// Placeholder set so the game is playable before the real pool lands.
// Replaced by the full, Capture-verified pool.
export const CHALLENGES: Challenge[] = [
  {
    id: "contents-owner-1",
    format: "which-technique",
    topic: "contents",
    tier: 1,
    technique: "rpm -qf",
    prompt: "Which package owns /etc/katana.conf?!",
    answer: "rpm -qf /etc/katana.conf",
    decoys: ["rpm -ql /etc/katana.conf", "rpm -qi /etc/katana.conf", "rpm -V /etc/katana.conf"],
    explanation: "-qf (query file) names the package that owns a file.",
    taunt: "You will never find my owner!",
    evidence: [],
  },
  {
    id: "contents-swipe-1",
    format: "swipe",
    topic: "contents",
    tier: 1,
    technique: "rpm -ql",
    statement: "rpm -ql lists the files in an installed package.",
    truth: true,
    explanation: "-ql (query list) prints every file the package installed.",
    evidence: [],
  },
  {
    id: "header-swipe-1",
    format: "swipe",
    topic: "header",
    tier: 1,
    technique: "rpm -qip",
    statement: "rpm -qi works on a .rpm file without -p.",
    truth: false,
    explanation: "Without -p, rpm queries the installed database. Add -p for a package file.",
    evidence: [],
  },
  {
    id: "verification-boss-1",
    format: "scroll",
    topic: "verification",
    tier: 2,
    technique: "rpm -V",
    capture: "verify-katana",
    prompt: "What changed in katana.conf?",
    answer: "Size, digest and mtime",
    decoys: ["Owner and group", "Permissions only", "Nothing, it is fine"],
    explanation: "S = size, 5 = digest, T = mtime differ from the package. c = config file.",
    evidence: [],
  },
];
