import type { Diagnosis } from "./types.ts";

// Diagnosis (診断 shindan), ADR 0005. Every option is a Capture; the broken states are planted by dojo/setup.sh.
export const DIAGNOSES: Diagnosis[] = [
  {
    id: "sshd-wont-start",
    name: "The gate that won't open",
    nameJa: "開かずの門",
    romaji: "akazu no mon",
    symptom: "sshd won't start. Nobody admits touching it.",
    steps: [
      {
        prompt: "Did any file of the package change?",
        answer: "dx-verify-sshd",
        decoys: ["dx-whatrequires-sshd", "dx-qf-sshd-config", "repolist"],
        evidence: [{ capture: "dx-verify-sshd", exitCode: 1, contains: ["S.5....T.  c /etc/ssh/sshd_config"] }],
        finding: "Size, digest and mtime of the config file (c) changed.",
      },
      {
        prompt: "What was added to that file last?",
        answer: "dx-tail-sshd-config",
        decoys: ["real-qc-sshd", "dx-qd-sshd", "dx-whatrequires-sshd"],
        evidence: [{ capture: "dx-tail-sshd-config", exitCode: 0, contains: ["PermitRootLogin ninja"] }],
        finding: "PermitRootLogin only takes yes, no, prohibit-password or forced-commands-only.",
      },
    ],
    rootCause: {
      prompt: "Root cause?",
      answer: "A hand edit broke sshd_config",
      decoys: ["openssh-server is not installed", "An update replaced sshd_config", "The sshd binary is missing"],
      evidence: [
        { capture: "dx-verify-sshd", contains: ["/etc/ssh/sshd_config"], notContains: ["missing"] },
        { capture: "dx-tail-sshd-config", contains: ["ninja"] },
      ],
    },
    explanation: "rpm -V names the changed file; reading it shows the bad line. rpm never reverts config edits on its own.",
  },
  {
    id: "dnf-says-conflict",
    name: "Two scrolls, one shelf",
    nameJa: "相容れぬ巻物",
    romaji: "aiirenu makimono",
    symptom: "dnf refuses to install dark-scroll: it reports a conflict.",
    steps: [
      {
        prompt: "What does the package file declare it conflicts with?",
        answer: "conflicts-dark-p",
        decoys: ["qlp-dark", "scripts-dark-p", "conflicts-katana"],
        evidence: [{ capture: "conflicts-dark-p", exitCode: 0, contains: ["dojo-scroll"] }],
        finding: "dark-scroll declares Conflicts: dojo-scroll.",
      },
      {
        prompt: "Is that package installed here?",
        answer: "dx-q-dojo-scroll",
        decoys: ["dx-whatrequires-dojo-scroll", "dx-ql-dojo-scroll", "repolist"],
        evidence: [{ capture: "dx-q-dojo-scroll", exitCode: 0, contains: ["dojo-scroll-"] }],
        finding: "dojo-scroll is installed, so the two cannot live side by side.",
      },
    ],
    rootCause: {
      prompt: "Root cause?",
      answer: "Conflicts: dojo-scroll, installed",
      decoys: ["A missing dependency on shuriken", "The repository is disabled", "Its %pre scriptlet failed"],
      evidence: [
        { capture: "upgrade-test-dark", exitCode: 1, contains: ["dojo-scroll conflicts with dark-scroll"] },
        { capture: "dx-q-dojo-scroll", exitCode: 0 },
      ],
    },
    explanation: "A Conflicts tag is checked against installed packages: rpm -qp --conflicts on the file, then rpm -q on the name.",
  },
  {
    id: "vanished-config",
    name: "The vanished stroke",
    nameJa: "消えた一筆",
    romaji: "kieta hitofude",
    symptom: "Your edit to ink-stone's config vanished after an update.",
    steps: [
      {
        prompt: "What did the update change?",
        answer: "dx-changelog-ink",
        decoys: ["dx-verify-ink", "dx-scripts-ink", "dx-qc-ink"],
        evidence: [{ capture: "dx-changelog-ink", exitCode: 0, contains: ["2.0-1", "New default: grind = fast"] }],
        finding: "Version 2.0 shipped a new default config.",
      },
      {
        prompt: "Did rpm leave anything next to the config?",
        answer: "dx-ls-ink",
        decoys: ["dx-qc-ink", "dx-qi-ink", "dx-scripts-ink"],
        evidence: [{ capture: "dx-ls-ink", exitCode: 0, contains: ["ink.conf.rpmsave"], notContains: ["rpmnew"] }],
        finding: "ink.conf.rpmsave holds your old edited file.",
      },
    ],
    rootCause: {
      prompt: "Root cause?",
      answer: "Plain %config: edit moved to .rpmsave",
      decoys: ["noreplace: new file in .rpmnew", "rpm -V reverted the file", "A %post scriptlet deleted it"],
      evidence: [
        { capture: "dx-fflags-ink", contains: ["c /etc/ink-stone/ink.conf", "cn /etc/katana.conf"] },
        { capture: "dx-tail-ink-rpmsave", contains: ["grind = gentle"] },
        { capture: "dx-scripts-ink", exitCode: 0, notContains: ["scriptlet"] },
      ],
    },
    explanation: "Edited %config files are moved to .rpmsave on update; %config(noreplace) keeps your file and adds .rpmnew.",
  },
  {
    id: "missing-binary",
    name: "The unlit lantern",
    nameJa: "灯らぬ提灯",
    romaji: "tomoranu chōchin",
    symptom: "lantern: command not found. It worked yesterday.",
    steps: [
      {
        prompt: "Is the package still installed?",
        answer: "dx-q-lantern",
        decoys: ["dx-qa-last-head", "dx-scripts-lantern", "repolist"],
        evidence: [{ capture: "dx-q-lantern", exitCode: 0, contains: ["lantern-1.0-1.noarch"] }],
        finding: "lantern is installed, so it was not removed.",
      },
      {
        prompt: "Are its files all in place?",
        answer: "dx-verify-lantern",
        decoys: ["dx-ql-lantern", "dx-qi-lantern", "dx-qf-lantern"],
        evidence: [{ capture: "dx-verify-lantern", exitCode: 1, contains: ["missing", "/usr/bin/lantern"] }],
        finding: "rpm -V reports /usr/bin/lantern as missing.",
      },
    ],
    rootCause: {
      prompt: "Root cause?",
      answer: "File deleted; package still installed",
      decoys: ["The package was removed", "The package never shipped it", "A newer version renamed it"],
      evidence: [
        { capture: "dx-ql-lantern", contains: ["/usr/bin/lantern"] },
        { capture: "dx-verify-lantern", contains: ["missing"] },
      ],
    },
    explanation: "rpm -ql lists what the package owns; rpm -V shows which of those files are gone from disk.",
  },
];
