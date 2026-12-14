# Next: spec for the post-v0.9 backlog

Decided in the review session on 2026-12-14. Terms follow `GLOSSARY.md`; the agreed v1 design is in `docs/design.md`. Each item lists what was decided and the open decisions to settle before building it. Unless an item says otherwise, the overlap rule in ADR 0001 applies: every new Challenge must hold on both Fedora (dnf5/rpm 6) and AlmaLinux (dnf4/rpm 4), and `npm run check:content` must prove it.

## 1. Animation: two-frame attacks

The current attacks feel too floaty and slow. Every attack move is exactly **two poses**:

1. **Wind-up**: a held stance, e.g. the kick stance. Shown for about 120–180ms.
2. **Strike**: the full attack, e.g. the leg fully extended. Shown with a hard cut and no tween between the two poses.

Then the existing impact freeze, flash and Enemy launch play.

- Travel across the stage is also a cut: speed lines plus an instant reposition, not a glide.
- The Enemy reacts in two frames as well: hurt pose, then launched.
- The Boss defeat combo is a sequence of these two-frame pairs, ending with the finisher.
- With reduced motion, keep the current calm version.
- **Done when:**
  - Every attack is a sequence of two-pose pairs.
  - No limb moves by interpolation.
  - A normal defeat takes about 500ms or less from answer to Enemy launch.

## 2. Incidents (Boss variant)

An Incident (事件 *jiken*) is a Boss made of 2–3 linked Challenges that investigate one event on the Dojo. Candidate Incidents:

- **The 03:00 intruder**:
  1. When did smoke-bomb arrive? (`rpm -q --last`)
  2. What did its Scriptlets run? (`rpm -q --scripts`)
  3. What did someone change on disk? (`rpm -V`)
- **The doorstep scroll**:
  1. Who built `dark-scroll*.rpm`? (`rpm -qip`)
  2. What would it run? (`rpm -qp --scripts`)
  3. What would it clash with? (`rpm -qp --conflicts`)
- **The missing stars**:
  1. What is wrong? (`rpm -V shuriken`)
  2. Who owns the missing file? (`rpm -qf`)
  3. What depends on that package? (`rpm -q --whatrequires`)

**Open decisions**
- How often an Incident replaces a regular Boss (proposal: every other Boss).
- Whether each step gets the Boss timer.
- Whether a Hit inside an Incident ends it or the investigation continues.
- How an Incident is scored.
- Whether steps can show output in more than one Challenge format.

## 3. Technique collection and Weak spots

- **Technique collection** (目録 *mokuroku*): a screen listing every Technique (~38 today, more as content grows). It marks which ones the player has answered correctly. Stored in localStorage only.
- **Weak spots**: a Technique whose most recent answer was wrong.
  - In normal Runs, about 1 in 5 Challenges is drawn from a Weak spot.
  - Practice mode can focus on Weak spots entirely.
- **Open decisions**
  - Whether to have a second level, "mastered" (proposal: correct 3 times in a row).
  - Where the Technique collection is reached from (title screen, Run over screen, or both).

## 4. Sysadmin content

All of it is read-only, as in v1. Downloading a package file without installing it counts as read-only.

### 4a. Unowned files

- Plant files that no package owns: for example a mysterious `/usr/local/bin/ninja-backdoor` and a stray file under `/etc`.
- Teach that `rpm -qf` reports "not owned by any package", and why that matters during an investigation.
- Possible tier-3 item: finding unowned files across a directory.

### 4b. Inspecting without installing

When asked which "repoquery part" to add, the user chose the most beginner-friendly option. That is this one rather than `--unneeded`/`--leaves`, because it builds directly on the existing `dark-scroll*.rpm` lessons.

- `dnf download dark-scroll`, then inspect it with `rpm -qip`, `rpm -qlp` and `rpm -qp --scripts`.
- `dnf repoquery --location dark-scroll` to see where a package would come from.
- `rpm2cpio pkg.rpm | cpio -t` as a tier-3 extra.
- dnf4 needs dnf-plugins-core for `download`. Whether this is in the overlap is decided by the capture.

### 4c. Reverse weak dependencies

- Add a Dojo package with `Supplements: katana` (e.g. `ninja-polish`), so all four weak-dependency directions exist in the Dojo.
- Teach `rpm -q --whatrecommends`, `--whatsupplements`, and the `dnf repoquery` equivalents.

### 4d. Hard tier with real packages

- Challenges about real distro packages: owners of well-known files, dependencies of core tools, and so on. Only facts that hold on both distros count.
- Answers must avoid version numbers.
- The Dojo setup has to install the needed real packages (e.g. `openssh-server`) from the distro repositories before it locks repositories down to the Dojo repo.
- The captures already show why this needs the evidence check: Fedora's image has `coreutils`, while AlmaLinux's has `coreutils-single`.
- **Open decisions**
  - Whether this is tier 3 or a new tier 4.
  - Whether these Challenges appear in normal Runs or only after a certain point.

## 5. Practice mode (稽古 *keiko*)

- Opt-in from the title screen. Normal Runs stay the default.
- No timer and no Hits that end the session. It lasts until the player stops.
- The explanation shows immediately after each answer.
- Fills the Technique collection, but never affects the high score or Rank.
- Can focus on Weak spots.
- **Open decision:** whether the player can also choose topics.

## 6. Typing Challenge (書道 *shodō*), desktop only

- Offered only with a fine pointer and a physical keyboard (`(pointer: fine)` and `(hover: hover)`), never on phones.
- The player types the command.
- Each Challenge lists the commands it accepts, and each accepted command is proven by a Capture on both distros.
- Typed input is normalised before matching:
  - extra whitespace is ignored;
  - separated or reordered short flags are equal: `-q -f` = `-qf` = `-fq`.
- Long-option spellings (`--file`) are added explicitly as accepted commands. There is no full rpm option parser.
- **Open decisions**
  - Whether a Typing Challenge is mixed into desktop Runs (and how often) or offered as its own mode.
  - Its time limit (proposal: about 20s).
  - Which Challenges have typing variants (full-command ones only, or the ____ fill-in-the-blank ones too).

## 7. Share card image

- A 1080×1080 PNG drawn on a canvas, after `document.fonts.ready`.
- Contents: title, Rank letter and title, score, max Combo, Bosses defeated, and the URL.
- Shared as a file through the Web Share API. Falls back to a download, then to the current text share.

## 8. Engineering

### 8a. Drift alarm

- A weekly GitHub Actions workflow runs the capture against:
  - the pinned images, to catch repository drift;
  - the newest Fedora and AlmaLinux tags, to warn before a version bump.
- Then it runs the content check.
- It opens or updates one issue listing the broken Challenges. It never commits, so normal builds still never run podman.
- **Needs:**
  - image overrides and an output-path override in `capture/run.ts` (e.g. via environment variables), so it doesn't overwrite `src/content/captures.json`;
  - podman on the runner (check the GitHub runner image when building).

### 8b. Tests for the content check

- Tests that deliberately corrupt Captures and content, and assert that `checkContent` reports each kind of problem:
  - wrong exit code;
  - missing or unexpected text;
  - a Boss whose output differs between distros;
  - dnf output in a Boss;
  - lines too wide or too many;
  - an option that is too long;
  - duplicate options;
  - a missing Example or unknown Capture.
