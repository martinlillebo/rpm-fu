# Next: spec for the post-v0.9 backlog

Decided in the review session on 2026-12-14. Every numbered section is built and deployed to GitHub Pages (https://martinlillebo.github.io/rpm-fu/); each carries a **Status** line or a DONE/REMOVED mark with deviations. Section 17 is the open backlog. Terms follow `GLOSSARY.md`; the agreed v1 design is in `docs/design.md`. Each item lists what was decided and the open decisions to settle before building it. Unless an item says otherwise, the overlap rule in ADR 0001 applies: every new Challenge must hold on both Fedora (dnf5/rpm 6) and AlmaLinux (dnf4/rpm 4), and `npm run check:content` must prove it.

## 1. Animation: two-frame attacks

**Status: done.** `src/ui/beats.ts` plays every attack as wind-up/strike pose pairs with hard cuts; travel is speed lines plus an instant reposition. Extras: holds after an answer are longer (longest after a Typing Challenge) so the explanation can be read.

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

**Status: done.** Incidents live in `src/content/incidents.ts` and reuse existing Boss Challenges as steps (ADR 0003). Deviation: step 1 of *The 03:00 intruder* uses `rpm -q --qf '%{INSTALLTIME:date}'` instead of `rpm -q --last`, and step 1 of *The doorstep scroll* uses `rpm -qp --qf '%{BUILDHOST}\n%{PACKAGER}'` instead of `rpm -qip`: the full outputs exceed the 40-column Boss width, and `rpm -qip` aligns its fields differently on rpm 4 and rpm 6.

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

**Open decisions** (now settled as play-test assumptions, see below)
- How often an Incident replaces a regular Boss (proposal: every other Boss).
- Whether each step gets the Boss timer.
- Whether a Hit inside an Incident ends it or the investigation continues.
- How an Incident is scored.
- Whether steps can show output in more than one Challenge format.

## 3. Technique collection and Weak spots

**Status: done.** `src/game/collection.ts` plus a Technique collection screen; Mastered = correct 3 times in a row, and a wrong answer drops it back to a Weak spot. Reached from the title and Run over screens.

- **Technique collection** (目録 *mokuroku*): a screen listing every Technique (~38 today, more as content grows). It marks which ones the player has answered correctly. Stored in localStorage only.
- **Weak spots**: a Technique whose most recent answer was wrong.
  - In normal Runs, about 1 in 5 Challenges is drawn from a Weak spot.
  - Practice mode can focus on Weak spots entirely.
- **Open decisions**
  - Whether to have a second level, "mastered" (proposal: correct 3 times in a row).
  - Where the Technique collection is reached from (title screen, Run over screen, or both).

## 4. Sysadmin content

**Status: done**, with the deviations listed per subsection.

All of it is read-only, as in v1. Downloading a package file without installing it counts as read-only.

### 4a. Unowned files

**Status: done.** `/usr/local/bin/ninja-backdoor` and `/etc/ninja-pact.conf` are planted; Challenges teach `rpm -qf` "not owned by any package", that `rpm -V` cannot see unowned files, and a tier-3 `find /etc … -exec rpm -qf` sweep. Deviation: no unowned-file Boss.

- Plant files that no package owns: for example a mysterious `/usr/local/bin/ninja-backdoor` and a stray file under `/etc`.
- Teach that `rpm -qf` reports "not owned by any package", and why that matters during an investigation.
- Possible tier-3 item: finding unowned files across a directory.

### 4b. Inspecting without installing

**Status: done.** Setup installs `cpio`, and `dnf-plugins-core` on dnf4 only; `dnf download`, `repoquery --location`, `-qlp`/`-qp --scripts` and `rpm2cpio | cpio -t` hold on both distros.

When asked which "repoquery part" to add, the user chose the most beginner-friendly option. That is this one rather than `--unneeded`/`--leaves`, because it builds directly on the existing `dark-scroll*.rpm` lessons.

- `dnf download dark-scroll`, then inspect it with `rpm -qip`, `rpm -qlp` and `rpm -qp --scripts`.
- `dnf repoquery --location dark-scroll` to see where a package would come from.
- `rpm2cpio pkg.rpm | cpio -t` as a tier-3 extra.
- dnf4 needs dnf-plugins-core for `download`. Whether this is in the overlap is decided by the capture.

### 4c. Reverse weak dependencies

**Status: done.** `ninja-polish` (`Supplements: katana`) is installed with plain `rpm -i` after the scripted history, so dnf history never sees it and dnf does not pull it in with katana.

- Add a Dojo package with `Supplements: katana` (e.g. `ninja-polish`), so all four weak-dependency directions exist in the Dojo.
- Teach `rpm -q --whatrecommends`, `--whatsupplements`, and the `dnf repoquery` equivalents.

### 4d. Hard tier with real packages

**Status: done** as tier 4, unlocked after the third Boss slot, with a 7s minimum timer (ADR 0004). `openssh-server` is installed before the repositories are locked to the Dojo repo. Deviation: the `coreutils` vs `coreutils-single` difference is not taught; answers avoid package names that differ between distros.

- Challenges about real distro packages: owners of well-known files, dependencies of core tools, and so on. Only facts that hold on both distros count.
- Answers must avoid version numbers.
- The Dojo setup has to install the needed real packages (e.g. `openssh-server`) from the distro repositories before it locks repositories down to the Dojo repo.
- The captures already show why this needs the evidence check: Fedora's image has `coreutils`, while AlmaLinux's has `coreutils-single`.
- **Open decisions**
  - Whether this is tier 3 or a new tier 4.
  - Whether these Challenges appear in normal Runs or only after a certain point.

## 5. Practice mode (稽古 *keiko*)

**Status: done.** Title screen offers "Practice · All" and "Practice · Weak spots". Practice never counts Bosses defeated, score or Rank.

- Opt-in from the title screen. Normal Runs stay the default.
- No timer and no Hits that end the session. It lasts until the player stops.
- The explanation shows immediately after each answer.
- Fills the Technique collection, but never affects the high score or Rank.
- Can focus on Weak spots.
- **Open decision:** whether the player can also choose topics.

## 6. Typing Challenge (書道 *shodō*), desktop only

**Status: done.** `src/game/typing.ts`. Deviations: the timer is 8s + 0.3s per character of the first accepted command, capped at 20s; long-option accepted commands exist where captured; the content check is stricter, requiring a Capture of every accepted command with the same exit code on both distros, satisfying the answer's Evidence.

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

**Status: done.** `src/ui/share.ts`.

- A 1080×1080 PNG drawn on a canvas, after `document.fonts.ready`.
- Contents: title, Rank letter and title, score, max Combo, Bosses defeated, and the URL.
- Shared as a file through the Web Share API. Falls back to a download, then to the current text share.

## 8. Engineering

### 8a. Drift alarm

**Status: built, never run on GitHub yet.** `.github/workflows/drift.yml`, pinned to `ubuntu-24.04` (Podman 4.9, Skopeo 1.13) because `ubuntu-latest` moved to 26.04. Capture reads `RPMFU_FEDORA_IMAGE`, `RPMFU_ALMA_IMAGE` and `RPMFU_CAPTURES_OUT`; `npm run check:content -- <path>` checks an alternate file. Closes the issue when everything holds again.

- A weekly GitHub Actions workflow runs the capture against:
  - the pinned images, to catch repository drift;
  - the newest Fedora and AlmaLinux tags, to warn before a version bump.
- Then it runs the content check.
- It opens or updates one issue listing the broken Challenges. It never commits, so normal builds still never run podman.
- **Needs:**
  - image overrides and an output-path override in `capture/run.ts` (e.g. via environment variables), so it doesn't overwrite `src/content/captures.json`;
  - podman on the runner (check the GitHub runner image when building).

### 8b. Tests for the content check

**Status: done.** `src/content/check.test.ts`.

- Tests that deliberately corrupt Captures and content, and assert that `checkContent` reports each kind of problem:
  - wrong exit code;
  - missing or unexpected text;
  - a Boss whose output differs between distros;
  - dnf output in a Boss;
  - lines too wide or too many;
  - an option that is too long;
  - duplicate options;
  - a missing Example or unknown Capture.

## Resolved decisions (assumed 2026-12-14, built in, revisit in play test)

These are assumptions, not play-tested choices. Rule values live in `src/game/rules.ts`.

- **Incidents**: replace every other Boss. Each step gets the Boss timer. A Hit costs a Hit as usual but the investigation continues to the next step (the Run can still end on Hits). Each step scores as a Boss Challenge; solving all steps without a Hit doubles the last step's points. Steps use one Challenge format each.
- **Technique collection**: has a "mastered" level (correct 3 times in a row). Reached from both the title screen and the Run over screen.
- **Hard tier with real packages**: a new tier 4, unlocked after the third Boss slot of a Run, with at least 7s on the timer.
- **Return to tab**: 600ms grace before the countdown resumes.
- **Practice mode**: choose "All" or "Weak spots"; no topic picker yet.
- **Typing Challenge**: mixed into desktop Runs, by tier 50% / 40% / 25% / 20% of eligible Challenges (`RULES.typingRate`), never a Boss; 8s + 0.3s per character, capped at 20s; full-command Challenges only (no fill-in-the-blank).

## 9. FOSS tributes (DONE)

Every item follows ADR 0002: only freely licensed or original designs, never modified distro or company logos.

- **Tux Mentor (ペンギン師匠 *Pengin-shishō*)**: an anime-style Tux who appears after some Bosses, bows, and drops a hint about a Weak spot. Credit Larry Ewing and The GIMP on a credits screen.
- **GNU elder hermit**: an original gnu (wildebeest) sage who speaks in short Free Software proverbs ("Freedom is the first technique"). Could host Practice mode (稽古 *keiko*).
- **Kernel temple**: an alternative stage, a temple with a penguin statue and server-rack lanterns; used for Boss or Incident (事件 *jiken*) fights.
- **Konami code**: ↑↑↓↓←→←→BA (keyboard, or swipes on the title screen) unlocks "Tux mode", where the Sensei is drawn as a penguin. Cosmetic only; no effect on score or Rank.
- **Settled decisions**
  - Tux Mentor: after the 1st, 4th, 7th… Boss cleared (an Incident counts once, when solved); the hint is free and names a Weak spot with its explanation, or gives a general tip. Stays for a reading time (at least 5 s, plus about 70 ms per character); tap to dismiss, but taps in the first 0.7 s are ignored.
  - GNU elder: hosts Practice mode only, with a new proverb per Challenge. No hints, no cost.
  - Kernel temple: the stage for every Incident step; plain Bosses keep the red Boss stage.
  - Tux mode: remembered in localStorage (`rpm-fu:tux-mode`); the code toggles it. On touch: swipe ↑↑↓↓←→←→ on the title, then tap twice (B, A).
  - Credits (謝辞 *shaji*) screen on the title menu.

## 10. Polish batch (DONE, 2026-12-14)

- **Desktop scroll**: mouse-wheel input over the margins outside `#app` is forwarded to the scrollable screen (`src/main.ts`).
- **Kick sounds**: `Sfx.kick(heavy)`, a swish followed by a thump; the heavy version is for the finisher.
- **VS card**: before each Boss and the first Incident step, Sensei vs Boss portraits slam in with a billing name (`src/ui/vs.ts`, rotating roster per Run; Incidents use their own name). ~1.2 s, tap/key skips, static under reduced motion; the Run stays paused, so the Boss timer is untouched.
- **Removed (2026-12-14)**: Dojo wall scrolls, `.rpm` crate props and the synthesized kiai voice shouts (they looked/sounded bad). The music keeps its short `kiai` drum-voice hits.
- **Music**: 4 fight tracks rotate per Run: fight, fight2, fight3 "raijin" (*in* scale) and fight4 "kaze" (*yo* scale).
- **Sensei art**: zōri sandals in every pose, a curved hachimaki with knot and tails, a reshaped beard.
- **Enemy variety**: `ninjaLook(index)` sets each Enemy's look deterministically:
  - headgear: kasa, hood, red straw fedora (see ADR 0002), band or mask;
  - straw packs;
  - sash colours;
  - arm guards;
  - slate and plum palettes.
- **Needs an ear/eye check in a browser**: none of the above has been play-tested.

## 11. Signatures, rpm -V flag drill, everyday flags, Typing feedback (DONE, 2026-12-14)

- **Signatures topic** (署名 *shomei*, new last entry in `TOPIC_ORDER`, 12 Challenges, tiers 1–4): `rpm -K`/`--checksig` on the unsigned doorstep dark-scroll*.rpm (`digests OK`), a sealed copy (`/root/sealed/katana-2.0-1.noarch.rpm`, `digests signatures OK`) and a copy tampered after signing (`/root/tampered/…`, `DIGESTS SIGNATURES NOT OK`, exit 1); `rpm -q gpg-pubkey` (+ `--qf '%{SUMMARY}\n'`); the `rpm -qi`/`-qip` Signature field; `gpgcheck=0` in the Dojo repo; why a doorstep .rpm is suspicious; a tier 4 real signed package (openssh-server).
  - Dojo setup installs `rpm-sign gnupg2 libcap`, makes a throwaway RSA key "Dojo Sensei", signs with `rpmsign --addsign` and imports the key with `rpm --import`. The key differs on every capture, so Evidence never relies on key IDs.
  - rpm 6 vs rpm 4 differences seen in the captures (only in Examples, never scored): `rpm -Kv` lines ("OpenPGP V4 … key fingerprint" vs "V4 … key ID"), gpg-pubkey Version = full fingerprint (rpm 6) vs short key ID (rpm 4), the header digest list, and the `rpm -qi` label width.
  - Signature lines are wider than 40 columns, so no Signatures Boss.
- **rpm -V flag drill** (verification, 16 Challenges): new package `training-dummy` (`dojo/specs/training-dummy.spec`, installed with plain `rpm -i`, never in the repo, so Transaction history and repo captures are unchanged), one tampering per file in `/usr/share/dummy/`: S (with 5, mtime restored), 5 (mtime restored), M, U, G, T, L, P (`setcap`), missing, plus the `c` marker on `/etc/training-dummy.conf`. One Boss per flag shows `rpm -V training-dummy | grep /<file>`.
  - **Deviation**: no D (device) Challenge. Rootless podman has no CAP_MKNOD, so a package with a device node can't be installed or tampered with in the capture container.
  - Pure S is not achievable: changing the size always changes the digest, so the size Boss shows `S.5......`.
- **Everyday flags** (25 Challenges, tiers 1–2): `-qa | grep` and `-qa '<glob>'`, `-qi`, `-qd`, `-qs` (database state, not a disk check), `-qlv`, `--qf` tags (VERSION, ARCH, SUMMARY, INSTALLTIME), `-qp` variants (`-qpR`, `-qpc`, `-qp --provides`), `--provides`/`--requires`/`--whatrequires`, `-qa --last`, `rpm -V`, `rpm -e --test` (+ `--nodeps` awareness) and `rpm -U --test` (read-only dry runs).
- **Balanced selection**: `selectChallenge` now picks a Technique uniformly, then one of its Challenges (`pickByTechnique`), so Techniques with many Challenges (rpm -qf had 11) no longer dominate. Test in `src/game/typing.test.ts`.
- **Typing feedback**: `explainTypingMiss()` in `src/game/typing.ts` returns up to 2 lines on a wrong Typing Challenge answer: nothing typed, wrong/misspelt tool, a command that answers another Challenge, a decoy, unknown rpm options, missing `-q`, missing/extra flags (named), misspelt or missing long options, wrong/misspelt target, else typo distance to the nearest Accepted command. Shown under the revealed answer on the fight screen (`.type-why`).
- **Docs in training-dummy**: `%doc README.md` and `%license LICENSE` give `rpm -qd` a real Example (with `rpm -qL` and shuriken's empty output) and a `-qd` vs `-qL` Challenge. Docs are installed on both distros (`rpm -i`, no nodocs), so there is no `rpm -qds` "not installed" Challenge.

## 12. Arcade side modes (DONE, 2026-12-14)

Continue, Attract mode and Name entry with the High-score table (Versus was removed 2026-12-14). Rule values live in `RULES.continue`, `RULES.attract` and `RULES.highScores` (`src/game/rules.ts`); pure logic in `src/game/continue.ts`, `highScores.ts`, `quiz.ts` (tests: `sideModes.test.ts`).

- **Settled decisions** (assumed, revisit in play test)
  - Continue (コンティニュー): once per Run. Offered after the Haiboku splash; 10 s to accept, then 15 s to answer.
    - The Challenge is a Weak spot if the player has any, else any Challenge. Never a scroll.
    - It counts in the Technique collection but scores nothing and is not in the Review scroll.
    - A correct answer restores one Hit (the Run resumes at 2 Hits with a fresh 始め!). The Combo stays at 0.
    - Declining, timing out or a wrong answer goes to the Run over screen. Practice mode never offers it.
  - Attract mode (デモ): after 20 s idle on the title (paused while the tab is hidden).
    - Loops tier 1–2 Challenges (no scrolls) as plain cards, shown 2.2 s then answered with the explanation for 4.5 s.
    - Any key or tap returns to the title without starting a Run. It records nothing.
  - High-score table (番付 *banzuke*): top 10 in localStorage `rpm-fu:high-scores`.
    - Each row stores initials, score, Rank, date and the hardest Technique solved (highest tier, latest on a tie).
    - Ties rank below older entries.
    - The old `rpm-fu:high-score` becomes a `???` row on first load and is removed on the first save.
    - The table is shown under the Run over stats. "New record" now means taking the No. 1 spot.
  - Name entry: 3 characters from A–Z, 0–9, `.` and `-`.
    - Input: swipe up/down on a letter, tap ▲/▼, or tap a letter to select it. Keyboard: type, ↑/↓, ←/→/Backspace, Enter.
    - The last initials are prefilled during a session.
- **Open**: sounds and music for the side modes (only the title/fight cues play now).

## 13. Diagnosis and Two schools (REMOVED, 2026-12-14)

Both modes and Versus were removed; ADRs 0005 and 0006 are withdrawn.

## 14. Character life (DONE, 2026-12-14)

- **Expressions**: eyes narrow on a wind-up, wince when hit (Sensei and Enemies), the Sensei smirks from Combo 5 (×2). CSS classes `windup`, `wince`, `smirk` on the fighter, set by `choreo.ts` and `FightView.setCombo`.
- **Trailing cloth**: on the cut to a strike the Sensei's sleeves and hakama trail behind for one drawn frame (42 ms, class `trailing`), then cut away. No tween; hidden with reduced motion.
- **Prop per topic**: one per topic in `TOPIC_ORDER` (`characters/props.ts`), slung in the stance and held in the back hand in action poses.
- **Defeat reactions**: hat / spill / headband / mask / bow, from `defeatReaction(look)`; drawn into the launched frame.
- **Boss outlines**: six original silhouettes (`BossKind`), one per name in `BOSS_NAMES`. The VS intro tells the stage which one (`FightView.setBoss`).
- **Wear**: headband tails lengthen and fray after each Boss cleared, up to 3 steps; reset per Run.
- **Idle**: blink and breathing at per-character rates (`--blink`, `--breathe`; each regular Enemy look gets its own). Off with reduced motion.
- **Rank outfit**: belt colour from `rankFor(loadHighScore())` (top of the High-score table) at each Run start.
- **Open**: the title and VS card still show the plain Sensei (no prop, wear or belt); bigger Wear steps if nobody notices them at phone size.


## 15. Variant sets, harder Bosses, rpm -V reading (DONE, 2026-12-14)

- **Armoury packages**: `naginata` (Requires tanto, Provides polearm, %post), `tanto` (Provides short-blade, %preun, untouched), `kusarigama` (Requires tanto, %pre, edited binary). Plain `rpm -i` after the scripted history, not in the repository; `naginata.conf` gets chmod 0600 (rpm -V shows M).
- **Variant sets** (ADR 0007): `variants` on a Challenge, attached in `src/content/challenges-variants.ts`; one version drawn per appearance, same id. `check:content` proves every version. Options were already shuffled per appearance.
- **Harder Bosses**: answers no longer copy the output verbatim. Prompts ask what the output implies (exposed to a CVE?, next release, which command left this mark, can you trust BUILDHOST), with decoys that misread the same output (other line, other release, other column).
- **rpm -V reading**: `src/content/challenges-verify-reading.ts`, swipes from silence → dots → each column → `?` → marker/missing → "which command did this?". The `rpm -V` Example note lists the columns.
- **Open**: the flag drill (`verify-flag-*`) still names the tampered file after the flag (`/usr/share/dummy/mode`); renaming would need new training-dummy paths.

## 16. Play-test fixes and editor weapons (DONE, 2026-12-14)

- **Incident stage bug**: the kernel temple's props used the class `temple`, which also hid the stage itself (`.stage.temple`) after the CSS moved into cascade layers. The props are now `.temple-props`.
- **Esc** returns to the title from a Run, Practice or the Run over screen; the abandoned Run is not recorded. The Practice STOP button still opens the Technique collection.
- **Fight music** starts at a random track per page load (`TrackPicker`).
- **Scenery**: two mountain ranges with a sunlit rim, rock streaks and valley mist; a stone-tiled courtyard floor (CSS only).
- **Title**: the romaji/English subtitle line is blank.
- **Enemy looks**: each Run starts at a random offset in the look sequence (`FightView.#lookOffset`), so Runs meet different Enemies. Hats and fedoras show two separate eyes; the scarf flutters around its own knot (`transform-box: fill-box`).
- **Themed weapons** (katana-less Enemies; a third keep kunai, each themed weapon ~1 in 6): Emacs star (four purple e-curl blades), Vim sai (faceted green diamond blade, engraved V, V prongs), Neovim blade (blue/green N segments), NixOS snowflake shuriken (adapted from the Nix logo, CC BY 4.0, credited). The Emacs war fan was removed (read as a "3"). See ADR 0002.
- **Typing Challenge rate** is per tier (`RULES.typingRate`), so easy commands are typed more often.

## 17. Open backlog

- **Flag drill give-away**: rename the `training-dummy` files so `rpm -V` drill paths don't name the flag (`/usr/share/dummy/mode`); needs a new capture.
- **Play test on a phone**: VS card, Tux Mentor layout, themed weapons at phone size, Continue and Name entry, Attract mode.
- **Drift alarm**: run `.github/workflows/drift.yml` once by hand from the Actions tab; it has never run.
- **Title and VS card** still show the plain Sensei (no prop, wear or belt).
- **Sounds for side modes** (Continue, Name entry, Attract mode).
- **Ideas not yet chosen** (from the 2026-12-14 review):
  - Learning: `man`-page-style Review scroll; a symptom-first investigation chapter; writing spec-file fields and seeing real `rpm -qp` output.
  - Fun: kernel-panic Run over screen; Dependency Hydra Boss; boot-log splash; Combo as load average; Ranks as systemd targets; gamepad support; endless night-shift (夜勤 *yakin*) mode.
  - Weapons: pipe kusarigama, `kill -9` shuriken, GNU horn kama, Git branch sai.
- **Kiai voices**: synthesis sounded bad and was removed; if wanted, use a few short CC0 recordings instead.
