import type { Challenge, ChallengeVariant } from "./types.ts";

// Variant sets (see docs/spec-next.md §15, ADR 0007): other captured versions of existing Challenges, so the
// answer cannot be memorised by package name or path. The armoury packages (naginata, tanto,
// kusarigama) exist for this. Facts differ per package: tanto is untouched, naginata.conf had its
// mode changed, kusarigama's binary was edited.

const ALL_FINE = [
  "A file was deleted",
  "A file was modified",
  "Permissions changed",
  "Nothing, it's fine",
] as const;
const others = (answer: string, all: readonly string[]) =>
  all.filter((o) => o !== answer) as [string, string, string];

export const VARIANTS: Record<string, ChallengeVariant[]> = {
  // ───────────────────────────── Package contents ─────────────────────────────
  "contents-owner-conf": [
    {
      prompt: "Which package owns /etc/tanto.conf?",
      answer: "rpm -qf /etc/tanto.conf",
      accepts: ["rpm -qf /etc/tanto.conf"],
      decoys: [
        "rpm -ql /etc/tanto.conf",
        "rpm -qi /etc/tanto.conf",
        "rpm -qc /etc/tanto.conf",
      ],
      evidence: [
        {
          capture: "qf-tanto-conf",
          exitCode: 0,
          contains: ["tanto-1.4-1.noarch"],
        },
      ],
    },
    {
      prompt: "Which package owns /etc/naginata.conf?",
      answer: "rpm -qf /etc/naginata.conf",
      accepts: ["rpm -qf /etc/naginata.conf"],
      decoys: [
        "rpm -ql /etc/naginata.conf",
        "rpm -qi /etc/naginata.conf",
        "rpm -qc /etc/naginata.conf",
      ],
      evidence: [
        {
          capture: "qf-naginata-conf",
          exitCode: 0,
          contains: ["naginata-3.1-2.noarch"],
        },
      ],
    },
  ],
  "contents-list-files": [
    {
      prompt: "List every file the naginata package installed!",
      answer: "rpm -ql naginata",
      accepts: ["rpm -ql naginata"],
      decoys: ["rpm -qf naginata", "rpm -qi naginata", "rpm -qa naginata"],
      evidence: [
        {
          capture: "ql-naginata",
          exitCode: 0,
          contains: ["/usr/bin/naginata", "/etc/naginata.conf"],
        },
        { capture: "ql-naginata-name-as-file", exitCode: 1 },
      ],
    },
    {
      prompt: "List every file the tanto package installed!",
      answer: "rpm -ql tanto",
      accepts: ["rpm -ql tanto"],
      decoys: ["rpm -qf tanto", "rpm -qi tanto", "rpm -qa tanto"],
      evidence: [
        {
          capture: "ql-tanto",
          exitCode: 0,
          contains: ["/usr/bin/tanto", "/etc/tanto.conf"],
        },
        { capture: "ql-tanto-name-as-file", exitCode: 1 },
      ],
    },
  ],
  "contents-config-files": [
    {
      prompt: "Show ONLY kusarigama's config files!",
      answer: "rpm -qc kusarigama",
      accepts: ["rpm -qc kusarigama"],
      decoys: [
        "rpm -qd kusarigama",
        "rpm -qs kusarigama",
        "rpm -qR kusarigama",
      ],
      evidence: [
        {
          capture: "qc-kusarigama",
          exitCode: 0,
          contains: ["/etc/kusarigama.conf"],
          notContains: ["/usr/bin/kusarigama"],
        },
      ],
    },
    {
      prompt: "Show ONLY naginata's config files!",
      answer: "rpm -qc naginata",
      accepts: ["rpm -qc naginata"],
      decoys: ["rpm -qd naginata", "rpm -qs naginata", "rpm -qR naginata"],
      evidence: [
        {
          capture: "qc-naginata",
          exitCode: 0,
          contains: ["/etc/naginata.conf"],
          notContains: ["/usr/bin/naginata"],
        },
      ],
    },
  ],
  "contents-owner-command": [
    {
      prompt: "Who owns the tanto command? Path unknown!",
      answer: "rpm -qf $(command -v tanto)",
      accepts: ["rpm -qf $(command -v tanto)"],
      decoys: ["rpm -qf tanto", "rpm -ql $(command -v tanto)", "rpm -qc tanto"],
      explanation: "-qf needs a path. command -v finds it: /usr/bin/tanto.",
      evidence: [
        {
          capture: "qf-command-v-tanto",
          exitCode: 0,
          contains: ["tanto-1.4-1.noarch"],
        },
        { capture: "ql-tanto-name-as-file", exitCode: 1 },
      ],
    },
  ],
  "contents-boss-two-owners": [
    {
      capture: "qf-two-files-armoury",
      prompt: "Which package owns /usr/bin/naginata?",
      answer: "naginata-3.1-2.noarch",
      decoys: ["tanto-1.4-1.noarch", "katana-2.0-1.noarch", "Both packages"],
      explanation:
        "-qf answers once per path, in order: tanto first, then naginata.",
      evidence: [
        {
          capture: "qf-two-files-armoury",
          exitCode: 0,
          contains: ["tanto-1.4-1.noarch\nnaginata-3.1-2.noarch"],
        },
      ],
    },
    {
      capture: "qf-two-files-conf",
      prompt: "Which package owns /usr/bin/kusarigama?",
      answer: "kusarigama-0.9-3.noarch",
      decoys: ["naginata-3.1-2.noarch", "tanto-1.4-1.noarch", "Nobody owns it"],
      explanation:
        "-qf answers once per path, in order: naginata.conf first, then kusarigama.",
      evidence: [
        {
          capture: "qf-two-files-conf",
          exitCode: 0,
          contains: ["naginata-3.1-2.noarch\nkusarigama-0.9-3.noarch"],
        },
      ],
    },
    {
      capture: "qf-two-files-mixed",
      prompt: "Which package owns /etc/katana.conf?",
      answer: "katana-2.0-1.noarch",
      decoys: ["smoke-bomb-3.1-4.noarch", "Nobody owns it", "Both packages"],
      explanation:
        "-qf answers once per path, in order: smoke-bomb first, then katana.",
      evidence: [
        {
          capture: "qf-two-files-mixed",
          exitCode: 0,
          contains: ["smoke-bomb-3.1-4.noarch\nkatana-2.0-1.noarch"],
        },
      ],
    },
  ],

  // ─────────────────────────────────── Header ───────────────────────────────────
  "header-qi": [
    {
      prompt: "Show naginata's summary, license and URL!",
      answer: "rpm -qi naginata",
      accepts: ["rpm -qi naginata"],
      decoys: ["rpm -ql naginata", "rpm -qc naginata", "rpm -qf naginata"],
      evidence: [
        {
          capture: "qi-naginata",
          exitCode: 0,
          contains: ["License", "MIT", "https://dojo.example/naginata"],
        },
      ],
    },
    {
      prompt: "Show kusarigama's summary, license and URL!",
      answer: "rpm -qi kusarigama",
      accepts: ["rpm -qi kusarigama"],
      decoys: [
        "rpm -ql kusarigama",
        "rpm -qc kusarigama",
        "rpm -qf kusarigama",
      ],
      evidence: [
        {
          capture: "qi-kusarigama",
          exitCode: 0,
          contains: ["License", "MIT", "https://dojo.example/kusarigama"],
        },
      ],
    },
  ],
  "header-q-installed": [
    {
      prompt: "Is tanto installed? Which version?",
      answer: "rpm -q tanto",
      accepts: ["rpm -q tanto"],
      decoys: ["rpm -i tanto", "rpm -e tanto", "rpm -U tanto"],
      taunt: "One wrong letter and your tanto is GONE!",
      evidence: [
        { capture: "q-tanto", exitCode: 0, contains: ["tanto-1.4-1.noarch"] },
      ],
    },
    {
      prompt: "Is kusarigama installed? Which version?",
      answer: "rpm -q kusarigama",
      accepts: ["rpm -q kusarigama"],
      decoys: ["rpm -i kusarigama", "rpm -e kusarigama", "rpm -U kusarigama"],
      taunt: "One wrong letter and your chain is GONE!",
      evidence: [
        {
          capture: "q-kusarigama",
          exitCode: 0,
          contains: ["kusarigama-0.9-3.noarch"],
        },
      ],
    },
  ],
  "header-qf-url": [
    {
      prompt: "Print ONLY tanto's URL!",
      answer: "rpm -q --qf %{URL} tanto",
      accepts: ["rpm -q --qf %{URL} tanto"],
      decoys: [
        "rpm -q --url tanto",
        "rpm -qu tanto",
        "rpm -qi --only URL tanto",
      ],
      evidence: [
        {
          capture: "qf-url-tanto",
          exitCode: 0,
          contains: ["https://dojo.example/tanto"],
        },
      ],
    },
  ],
  "header-boss-release": [
    {
      capture: "q-naginata",
      answer: "3.1-3",
      decoys: ["3.2-2", "3.1-2.1", "4.0-1"],
      explanation:
        "Upstream version stays 3.1. Each rebuild by the packager bumps the release: 2 → 3.",
      evidence: [
        {
          capture: "q-naginata",
          exitCode: 0,
          contains: ["naginata-3.1-2.noarch"],
        },
      ],
    },
    {
      capture: "q-kusarigama",
      answer: "0.9-4",
      decoys: ["1.0-3", "0.9-3.1", "0.10-3"],
      explanation:
        "Upstream version stays 0.9. Each rebuild by the packager bumps the release: 3 → 4.",
      evidence: [
        {
          capture: "q-kusarigama",
          exitCode: 0,
          contains: ["kusarigama-0.9-3.noarch"],
        },
      ],
    },
    {
      capture: "q-tanto",
      answer: "1.4-2",
      decoys: ["1.5-1", "1.4-1.1", "2.4-1"],
      explanation:
        "Upstream version stays 1.4. Each rebuild by the packager bumps the release: 1 → 2.",
      evidence: [
        { capture: "q-tanto", exitCode: 0, contains: ["tanto-1.4-1.noarch"] },
      ],
    },
  ],
  "header-boss-not-installed": [
    {
      capture: "q-three-dark",
      answer: "dark-scroll",
      decoys: ["naginata", "tanto", "None, all three are"],
      evidence: [
        {
          capture: "q-three-dark",
          exitCode: 1,
          contains: [
            "package dark-scroll is not installed",
            "naginata-3.1-2.noarch",
            "tanto-1.4-1.noarch",
          ],
        },
      ],
    },
    {
      capture: "q-three-old",
      answer: "old-scroll",
      decoys: ["shuriken", "smoke-bomb", "None, all three are"],
      evidence: [
        {
          capture: "q-three-old",
          exitCode: 1,
          contains: [
            "package old-scroll is not installed",
            "shuriken-1.0-1.noarch",
            "smoke-bomb-3.1-4.noarch",
          ],
        },
      ],
    },
    {
      capture: "q-three-rusty",
      answer: "rusty-katana",
      decoys: ["kusarigama", "dojo-scroll", "None, all three are"],
      evidence: [
        {
          capture: "q-three-rusty",
          exitCode: 1,
          contains: [
            "package rusty-katana is not installed",
            "kusarigama-0.9-3.noarch",
            "dojo-scroll-1.0-1.noarch",
          ],
        },
      ],
    },
  ],
  "daily-qa-grep": [
    {
      prompt: "Is any tanto installed? Search ALL packages!",
      answer: "rpm -qa | grep tanto",
      accepts: ["rpm -qa | grep tanto"],
      decoys: ["rpm -ql | grep tanto", "rpm -qf tanto", "rpm -qc | grep tanto"],
      evidence: [
        {
          capture: "qa-grep-tanto",
          exitCode: 0,
          contains: ["tanto-1.4-1.noarch"],
        },
      ],
    },
  ],
  "daily-qa-pattern-scroll": [
    {
      capture: "qa-pattern-scroll",
      prompt: "Which scroll package is installed?",
      answer: "dojo-scroll",
      decoys: ["dark-scroll", "old-scroll", "None"],
      explanation:
        "dark-scroll is only in the repository and on the doorstep; rpm -qa lists installed ones.",
      evidence: [
        {
          capture: "qa-pattern-scroll",
          exitCode: 0,
          contains: ["dojo-scroll-1.0-1.noarch"],
          notContains: ["dark-scroll", "old-scroll"],
        },
      ],
    },
    {
      capture: "qa-pattern-blade",
      prompt: "Which blade package is installed?",
      answer: "None by that name",
      decoys: ["katana", "tanto", "short-blade"],
      explanation:
        "-qa matches package NAMES. 'blade' and 'short-blade' are capabilities: use --whatprovides.",
      evidence: [{ capture: "qa-pattern-blade", notContains: ["blade"] }],
    },
  ],
  "daily-qf-arch": [
    {
      capture: "qf-name-arch-naginata",
      prompt: "What does %{ARCH} say about naginata?",
      evidence: [
        {
          capture: "qf-name-arch-naginata",
          exitCode: 0,
          contains: ["naginata noarch"],
        },
      ],
    },
  ],
  "history-boss-installtime": [
    {
      capture: "build-install-naginata",
      prompt: "When did naginata arrive in the Dojo?",
      answer: "Jan 3, 00:00 (line 2)",
      decoys: [
        "Jan 1 (line 1)",
        "Jan 6, changelog date",
        "When Sensei built it",
      ],
      explanation:
        "Line 1 is BUILDTIME (when it was made), line 2 INSTALLTIME (when it arrived HERE).",
      taunt: undefined,
      evidence: [
        {
          capture: "build-install-naginata",
          exitCode: 0,
          contains: ["Thu Jan 01 2026\nSat Jan  3 00:00"],
        },
      ],
    },
    {
      capture: "build-install-tanto",
      prompt: "When was tanto built?",
      answer: "Jan 1 (line 1)",
      decoys: [
        "Jan 3, 00:00 (line 2)",
        "Jan 2, changelog date",
        "At install time",
      ],
      explanation:
        "Line 1 is BUILDTIME (when it was made), line 2 INSTALLTIME (when it arrived HERE).",
      taunt: undefined,
      evidence: [
        {
          capture: "build-install-tanto",
          exitCode: 0,
          contains: ["Thu Jan 01 2026\nSat Jan  3 00:00:00 2026"],
        },
      ],
    },
  ],

  // ───────────────────────────────── Changelog ─────────────────────────────────
  "changelog-which": [
    {
      prompt: "Show the packager's change notes for tanto!",
      answer: "rpm -q --changelog tanto",
      accepts: ["rpm -q --changelog tanto"],
      decoys: [
        "dnf history info tanto",
        "rpm -qi tanto",
        "rpm -q --last tanto",
      ],
      evidence: [
        {
          capture: "changelog-tanto",
          exitCode: 0,
          contains: ["CVE-NINJA-0013"],
        },
      ],
    },
    {
      prompt: "Show the packager's change notes for naginata!",
      answer: "rpm -q --changelog naginata",
      accepts: ["rpm -q --changelog naginata"],
      decoys: [
        "dnf history info naginata",
        "rpm -qi naginata",
        "rpm -q --last naginata",
      ],
      evidence: [
        {
          capture: "changelog-naginata",
          exitCode: 0,
          contains: ["CVE-NINJA-0077"],
        },
      ],
    },
  ],
  "changelog-boss-cve": [
    {
      capture: "changelog-tanto",
      prompt: "Is tanto 1.3-1 exposed to CVE-NINJA-0013?",
      answer: "No: 1.3-1 has the fix",
      decoys: [
        "Yes: fixed only in 1.4-1",
        "Yes: only newest is safe",
        "Unknown: needs rpm -V",
      ],
      explanation:
        "The fix sits under 1.3-1, and later releases keep it. The top entry fixed nothing new.",
      taunt: "My chipped tip is UNSTOPPABLE!",
      evidence: [
        {
          capture: "changelog-tanto",
          exitCode: 0,
          contains: ["1.3-1\n- Fixed CVE-NINJA-0013"],
        },
      ],
    },
    {
      capture: "changelog-naginata",
      prompt: "Is naginata 3.1-1 exposed to CVE-NINJA-0077?",
      answer: "Yes: fixed only in 3.1-2",
      decoys: [
        "No: same version 3.1",
        "No: 3.1-1 is in the log",
        "Unknown: needs rpm -V",
      ],
      explanation:
        "Same upstream version, new release: the packager shipped the fix as rebuild 3.1-2.",
      taunt: "My loose blade is UNSTOPPABLE!",
      evidence: [
        {
          capture: "changelog-naginata",
          exitCode: 0,
          contains: ["3.1-2\n- Fixed CVE-NINJA-0077", "3.1-1\n- Longer shaft"],
        },
      ],
    },
  ],
  "changelog-boss-what-changed": [
    {
      capture: "changelog-kusarigama",
      prompt: "Which release first had the longer chain?",
      answer: "0.9-2",
      decoys: ["0.9-3", "0.9-1", "Dec 18 2025"],
      explanation:
        "Entries belong to the release header above them. 0.9-3 kept the chain and added weight.",
      evidence: [
        {
          capture: "changelog-kusarigama",
          exitCode: 0,
          contains: ["0.9-2\n- Longer chain"],
        },
      ],
    },
    {
      capture: "changelog-naginata",
      prompt: "Which release first had the longer shaft?",
      answer: "3.1-1",
      decoys: ["3.1-2", "3.0-1", "Dec 05 2025"],
      explanation:
        "Entries belong to the release header above them. 3.1-2 kept the shaft and fixed a CVE.",
      evidence: [
        {
          capture: "changelog-naginata",
          exitCode: 0,
          contains: ["3.1-1\n- Longer shaft"],
        },
      ],
    },
  ],

  // ──────────────────────────────── Dependencies ────────────────────────────────
  "deps-requires": [
    {
      prompt: "What does kusarigama need in order to work?",
      answer: "rpm -q --requires kusarigama",
      accepts: ["rpm -q --requires kusarigama"],
      decoys: [
        "rpm -q --provides kusarigama",
        "rpm -qi kusarigama",
        "rpm -qc kusarigama",
      ],
      explanation:
        "--requires lists what kusarigama needs: tanto. --whatrequires is the reverse.",
      evidence: [
        { capture: "requires-kusarigama", exitCode: 0, contains: ["tanto"] },
      ],
    },
    {
      prompt: "What does naginata need in order to work?",
      answer: "rpm -q --requires naginata",
      accepts: ["rpm -q --requires naginata"],
      decoys: [
        "rpm -q --provides naginata",
        "rpm -qi naginata",
        "rpm -qc naginata",
      ],
      explanation:
        "--requires lists what naginata needs: tanto >= 1.2. --whatrequires is the reverse.",
      evidence: [
        {
          capture: "requires-naginata",
          exitCode: 0,
          contains: ["tanto >= 1.2"],
        },
      ],
    },
  ],
  "deps-whatrequires": [
    {
      prompt: "Which installed packages depend on tanto?",
      answer: "rpm -q --whatrequires tanto",
      accepts: ["rpm -q --whatrequires tanto"],
      decoys: [
        "rpm -q --requires tanto",
        "rpm -q --whatprovides tanto",
        "rpm -qf tanto",
      ],
      explanation:
        "--whatrequires X: who directly requires X? Here, naginata and kusarigama.",
      taunt: "Pull tanto and the armoury CRUMBLES!",
      evidence: [
        {
          capture: "whatrequires-tanto",
          exitCode: 0,
          contains: ["naginata-3.1-2.noarch", "kusarigama-0.9-3.noarch"],
        },
      ],
    },
  ],
  "deps-provides": [
    {
      prompt: "What capabilities does naginata offer others?",
      answer: "rpm -q --provides naginata",
      accepts: ["rpm -q --provides naginata"],
      decoys: [
        "rpm -q --requires naginata",
        "rpm -qR naginata",
        "rpm -qi naginata",
      ],
      explanation:
        "--provides lists capabilities, like 'polearm', that other packages can require.",
      evidence: [
        {
          capture: "provides-naginata",
          exitCode: 0,
          contains: ["polearm = 3.1"],
        },
      ],
    },
    {
      prompt: "What capabilities does tanto offer others?",
      answer: "rpm -q --provides tanto",
      accepts: ["rpm -q --provides tanto"],
      decoys: [
        "rpm -q --requires tanto",
        "rpm -q --whatprovides tanto",
        "rpm -qi tanto",
      ],
      explanation:
        "--provides lists capabilities, like 'short-blade', that other packages can require.",
      evidence: [
        {
          capture: "provides-tanto",
          exitCode: 0,
          contains: ["short-blade = 1.4"],
        },
      ],
    },
  ],
  "deps-boss-provides": [
    {
      capture: "provides-tanto",
      prompt: "Something requires 'short-blade'. What satisfies it?",
      answer: "tanto",
      decoys: ["katana", "naginata", "kusarigama"],
      explanation:
        "tanto Provides 'short-blade = 1.4'. katana provides 'blade', a different name.",
      evidence: [
        {
          capture: "provides-tanto",
          exitCode: 0,
          contains: ["short-blade = 1.4"],
        },
        {
          capture: "whatprovides-short-blade",
          exitCode: 0,
          contains: ["tanto-1.4-1.noarch"],
          notContains: ["katana", "naginata"],
        },
      ],
    },
    {
      capture: "provides-naginata",
      prompt: "Something requires 'polearm'. What satisfies it?",
      answer: "naginata",
      decoys: ["katana", "tanto", "broken-naginata"],
      explanation:
        "naginata Provides 'polearm = 3.1'. broken-naginata is what it Conflicts with.",
      evidence: [
        {
          capture: "provides-naginata",
          exitCode: 0,
          contains: ["polearm = 3.1"],
        },
      ],
    },
    {
      capture: "provides-shuriken",
      prompt: "Something requires 'throwing-star'. What satisfies it?",
      answer: "shuriken",
      decoys: ["katana", "smoke-bomb", "dark-scroll"],
      explanation:
        "shuriken Provides 'throwing-star = 1.0'. The capability name differs from the package name.",
      evidence: [
        {
          capture: "provides-shuriken",
          exitCode: 0,
          contains: ["throwing-star = 1.0"],
        },
      ],
    },
  ],
  "deps-boss-whatrequires": [
    {
      capture: "whatrequires-tanto",
      prompt: "Which installed packages directly require tanto?",
      answer: "naginata and kusarigama",
      decoys: ["Nothing", "Only naginata", "katana and shuriken"],
      explanation:
        "Both list tanto in their Requires. Erase tanto and both break.",
      evidence: [
        {
          capture: "whatrequires-tanto",
          exitCode: 0,
          contains: ["naginata-3.1-2.noarch", "kusarigama-0.9-3.noarch"],
        },
      ],
    },
    {
      capture: "whatrequires-katana",
      prompt: "Which installed packages directly require katana?",
      answer: "Only dojo-scroll",
      decoys: ["Nothing", "dojo-scroll and shuriken", "ninja-polish"],
      explanation:
        "dojo-scroll Requires katana. ninja-polish only Supplements it: a weak dependency.",
      evidence: [
        {
          capture: "whatrequires-katana",
          exitCode: 0,
          contains: ["dojo-scroll-1.0-1.noarch"],
          notContains: ["ninja-polish", "shuriken"],
        },
      ],
    },
  ],

  // ───────────────────────────────── Scriptlets ─────────────────────────────────
  "scripts-which": [
    {
      prompt: "What does naginata run when installed?",
      answer: "rpm -q --scripts naginata",
      accepts: ["rpm -q --scripts naginata"],
      decoys: [
        "rpm -qs naginata",
        "rpm -q --exec naginata",
        "rpm -qc naginata",
      ],
      evidence: [
        {
          capture: "scripts-naginata",
          exitCode: 0,
          contains: ["The long blade sweeps."],
        },
      ],
    },
  ],
  "scripts-boss-pre": [
    {
      capture: "scripts-kusarigama",
      prompt: "When does 'Unwinding the chain.' run?",
      answer: "Before install",
      decoys: ["After install", "Before removal", "Never"],
      explanation: "preinstall = %pre: runs before any file is written.",
      taunt: undefined,
      evidence: [
        {
          capture: "scripts-kusarigama",
          exitCode: 0,
          contains: [
            'preinstall scriptlet (using /bin/sh):\necho "Unwinding the chain."',
          ],
        },
      ],
    },
  ],
  "scripts-boss-preun": [
    {
      capture: "scripts-tanto",
      prompt: "When does 'The tanto is sheathed.' run?",
      answer: "Before removal",
      decoys: ["Before install", "After install", "Never"],
      explanation:
        "preuninstall = %preun: runs when the package is being erased.",
      evidence: [
        {
          capture: "scripts-tanto",
          exitCode: 0,
          contains: [
            'preuninstall scriptlet (using /bin/sh):\necho "The tanto is sheathed."',
          ],
        },
      ],
    },
    {
      capture: "scripts-naginata",
      prompt: "When does 'The long blade sweeps.' run?",
      answer: "After install",
      decoys: ["Before install", "Before removal", "Never"],
      explanation: "postinstall = %post: runs after the files land.",
      evidence: [
        {
          capture: "scripts-naginata",
          exitCode: 0,
          contains: [
            'postinstall scriptlet (using /bin/sh):\necho "The long blade sweeps."',
          ],
        },
      ],
    },
  ],

  // ──────────────────────────────── Verification ────────────────────────────────
  "verify-which": [
    {
      prompt: "Has anyone tampered with tanto's files?!",
      answer: "rpm -V tanto",
      accepts: ["rpm -V tanto"],
      decoys: ["rpm -qi tanto", "rpm -K tanto", "dnf check tanto"],
      evidence: [
        { capture: "verify-tanto", exitCode: 0 },
        { capture: "checksig-tanto-name", exitCode: 1 },
      ],
    },
    {
      prompt: "Has anyone tampered with naginata's files?!",
      answer: "rpm -V naginata",
      accepts: ["rpm -V naginata"],
      decoys: ["rpm -qi naginata", "rpm -K naginata", "dnf check naginata"],
      evidence: [
        {
          capture: "verify-naginata",
          exitCode: 1,
          contains: ["/etc/naginata.conf"],
        },
        { capture: "checksig-naginata-name", exitCode: 1 },
      ],
    },
  ],
  "verify-boss-katana": [
    {
      capture: "verify-naginata",
      answer: "Changed its permissions",
      decoys: [
        "Edited its contents",
        "Only touched it (mtime)",
        "Changed its owner",
      ],
      explanation:
        "Only M (mode) is set: chmod. Size (S) and digest (5) still match.",
      taunt: undefined,
      evidence: [
        {
          capture: "verify-naginata",
          exitCode: 1,
          contains: [".M.......  c /etc/naginata.conf"],
        },
      ],
    },
    {
      capture: "verify-kusarigama",
      explanation:
        "S + 5 on /usr/bin, no c: the program itself was rewritten. Far worse than a config!",
      taunt: undefined,
      evidence: [
        {
          capture: "verify-kusarigama",
          exitCode: 1,
          contains: ["S.5......    /usr/bin/kusarigama"],
        },
      ],
    },
    {
      capture: "verify-dummy-mtime",
      answer: "Only touched it (mtime)",
      decoys: [
        "Edited its contents",
        "Changed its permissions",
        "Changed its owner",
      ],
      explanation:
        "Only T: the timestamp moved, content is the same (no S, no 5). Someone ran touch.",
      taunt: undefined,
      evidence: [
        { capture: "verify-dummy-mtime", exitCode: 0, contains: [".......T."] },
      ],
    },
    {
      capture: "verify-dummy-owner",
      answer: "Changed its owner",
      decoys: [
        "Edited its contents",
        "Changed its permissions",
        "Only touched it (mtime)",
      ],
      explanation: "U = user ownership: chown. Nothing else differs.",
      taunt: undefined,
      evidence: [
        { capture: "verify-dummy-owner", exitCode: 0, contains: [".....U..."] },
      ],
    },
  ],
  "verify-boss-mode": [
    {
      capture: "verify-dummy-owner",
      answer: "chown",
      decoys: ["chmod", "chgrp", "touch"],
      explanation: "U = user ownership. chown changes the owner.",
      taunt: undefined,
      evidence: [
        { capture: "verify-dummy-owner", exitCode: 0, contains: [".....U..."] },
      ],
    },
    {
      capture: "verify-dummy-group",
      answer: "chgrp",
      decoys: ["chown", "chmod", "setcap"],
      explanation: "G = group ownership. chgrp (or chown :group) changes it.",
      taunt: undefined,
      evidence: [
        { capture: "verify-dummy-group", exitCode: 0, contains: ["......G.."] },
      ],
    },
    {
      capture: "verify-dummy-mtime",
      answer: "touch",
      decoys: ["chmod", "echo >> file", "chown"],
      explanation: "T alone = only the mtime moved. touch does exactly that.",
      taunt: undefined,
      evidence: [
        { capture: "verify-dummy-mtime", exitCode: 0, contains: [".......T."] },
      ],
    },
    {
      capture: "verify-dummy-caps",
      answer: "setcap",
      decoys: ["chmod", "chown", "touch"],
      explanation:
        "P = file capabilities. setcap grants powers without setuid.",
      taunt: undefined,
      evidence: [
        { capture: "verify-dummy-caps", exitCode: 0, contains: ["........P"] },
      ],
    },
    {
      capture: "verify-naginata",
      answer: "chmod",
      decoys: ["chown", "sed -i", "touch"],
      explanation:
        "M = mode (permissions). chmod changes M alone. c = it's a config file.",
      taunt: undefined,
      evidence: [
        {
          capture: "verify-naginata",
          exitCode: 1,
          contains: [".M.......  c /etc/naginata.conf"],
        },
      ],
    },
  ],
  "verify-boss-missing": [
    {
      capture: "verify-dummy-digest",
      answer: "A file was modified",
      decoys: others("A file was modified", ALL_FINE),
      explanation: "5 = digest differs: same size, different content.",
      taunt: undefined,
      evidence: [
        {
          capture: "verify-dummy-digest",
          exitCode: 0,
          contains: ["..5......"],
        },
      ],
    },
    {
      capture: "verify-smoke-bomb",
      answer: "Permissions changed",
      decoys: others("Permissions changed", ALL_FINE),
      explanation: "M = mode: permissions. Contents (S, 5) still match.",
      taunt: undefined,
      evidence: [
        {
          capture: "verify-smoke-bomb",
          exitCode: 1,
          contains: [".M.......    /usr/bin/smoke-bomb"],
        },
      ],
    },
    {
      capture: "verify-tanto",
      answer: "Nothing, it's fine",
      decoys: others("Nothing, it's fine", ALL_FINE),
      explanation:
        "No output, exit 0: every checked attribute matches the database.",
      taunt: undefined,
      evidence: [
        { capture: "verify-tanto", exitCode: 0, notContains: ["tanto"] },
      ],
    },
  ],
  "verify-boss-three": [
    {
      prompt: "Whose PERMISSIONS were changed?",
      answer: "/usr/bin/smoke-bomb",
      decoys: ["/etc/katana.conf", "/usr/share/shuriken/stars", "None of them"],
      explanation:
        "M (mode) is set only for smoke-bomb. katana.conf changed content, stars is gone.",
      evidence: [
        {
          capture: "verify-three",
          exitCode: 3,
          contains: [".M.......    /usr/bin/smoke-bomb"],
        },
      ],
    },
    {
      prompt: "Which file is GONE from disk?",
      answer: "/usr/share/shuriken/stars",
      decoys: ["/etc/katana.conf", "/usr/bin/smoke-bomb", "None of them"],
      explanation:
        "'missing' replaces the test columns. The others exist but differ.",
      evidence: [
        {
          capture: "verify-three",
          exitCode: 3,
          contains: ["missing     /usr/share/shuriken/stars"],
        },
      ],
    },
  ],
};

/** Attach the variant sets above to their base Challenges. */
export function withVariants(challenges: Challenge[]): Challenge[] {
  const ids = new Set(challenges.map((c) => c.id));
  for (const id of Object.keys(VARIANTS))
    if (!ids.has(id)) throw new Error(`Variants for unknown Challenge ${id}`);
  return challenges.map((c) =>
    VARIANTS[c.id] ? { ...c, variants: VARIANTS[c.id] } : c,
  );
}

// Standalone armoury Challenges: facts that have no katana counterpart.
export const ARMOURY_CHALLENGES: Challenge[] = [
  {
    id: "verify-boss-kusarigama",
    format: "scroll",
    topic: "verification",
    tier: 2,
    technique: "rpm -V",
    capture: "verify-kusarigama",
    prompt: "Which kusarigama file was tampered with?",
    answer: "/usr/bin/kusarigama",
    decoys: ["/etc/kusarigama.conf", "chain.txt", "None of them"],
    explanation:
      "S.5 on a file without 'c': the program itself was edited. Far worse than a config!",
    evidence: [
      {
        capture: "verify-kusarigama",
        exitCode: 1,
        contains: ["S.5......    /usr/bin/kusarigama"],
        notContains: ["kusarigama.conf", "chain.txt"],
      },
    ],
  },
  {
    id: "deps-swipe-kusarigama-requires",
    format: "swipe",
    topic: "dependencies",
    tier: 1,
    technique: "rpm -q --requires",
    statement: "kusarigama requires tanto.",
    truth: true,
    explanation: "rpm -q --requires kusarigama lists tanto among its needs.",
    evidence: [
      { capture: "requires-kusarigama", exitCode: 0, contains: ["tanto"] },
    ],
  },
  {
    id: "deps-swipe-tanto-requires",
    format: "swipe",
    topic: "dependencies",
    tier: 2,
    technique: "rpm -q --requires",
    statement: "tanto requires naginata.",
    truth: false,
    explanation:
      "Other way round: naginata requires tanto >= 1.2. tanto needs no Dojo package.",
    evidence: [
      { capture: "requires-tanto", exitCode: 0, notContains: ["naginata"] },
      { capture: "requires-naginata", exitCode: 0, contains: ["tanto >= 1.2"] },
    ],
  },
];
