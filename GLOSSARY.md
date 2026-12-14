# RPM-FU!! 依存地獄の拳

A short, over-the-top arcade game that teaches how to inspect RPM packages and dnf history with `rpm` and `dnf`. Terms below are canonical in English; the Japanese name is what the player sees.

## Package knowledge

**Package contents**:
The files and directories a package installs.
_Avoid_: Payload (unless specifically meaning the compressed archive)

**Header**:
The descriptive fields stored in a package: name, version, release, arch, license, build host, and similar.
_Avoid_: Package info, metadata (too broad)

**Dependency**:
A relationship between packages: requires, provides, conflicts, obsoletes, and weak dependencies (recommends, suggests, supplements, enhances).
_Avoid_: Requirement (that is one dependency kind only)

**Scriptlet**:
A shell snippet in a package that runs at install, upgrade or removal time, including triggers.
_Avoid_: Hook, install script

**Repository metadata**:
Information a repository publishes about the packages it offers, available without installing them.
_Avoid_: Repo info, remote metadata

**Verification**:
Comparing installed files against what the package says they should be (size, digest, permissions, owner, mtime, etc.).
_Avoid_: Integrity check, validation

**Signature**:
A cryptographic seal on a package file, checked with `rpm -K` against keys imported into rpm (gpg-pubkey). Proves origin; a digest only proves the file is intact.
_Avoid_: Checksum, GPG check (gpgcheck is the dnf repo setting that enforces it)

## History

**Changelog**:
The packager's record of changes made to a package across its releases, stored inside the package.
_Avoid_: Package history, release notes

**Transaction history**:
dnf's record of what it did on a specific system: which packages were installed, upgraded or removed, when, and by whom.
_Avoid_: Package history, install log

## Game

**Run**:
One play session, from the start until the third Hit. Shown as 試合 (*shiai*).
_Avoid_: Game, round, level

**Challenge**:
One question with a format, a time limit and exactly one correct answer. In a Typing Challenge, that one answer may have several accepted spellings.
_Avoid_: Question, puzzle, task

**Typing Challenge**:
A desktop-only Challenge where the player types the command instead of choosing it. Shown as 書道 (*shodō*).
_Avoid_: Type-it round, free input

**Accepted command**:
One spelling of the command that a Typing Challenge counts as correct. Each needs its own Capture on both distros.
_Avoid_: Alias, synonym, alternative answer

**Incident**:
A Boss made of 2–3 linked Challenges that investigate one event on the Dojo. Shown as 事件 (*jiken*).
_Avoid_: Chain, story mode, multi-boss

**Hit**:
A wrong answer or a timed-out Challenge.
_Avoid_: Miss, fail, life lost

**Combo**:
A streak of consecutive correct answers. It multiplies the score. Shown as 連撃 (*rengeki*).
_Avoid_: Streak, chain

**Technique**:
One rpm/dnf command form being taught, such as `rpm -qf`. Shown as 技 (*waza*).
_Avoid_: Move, skill, command (too broad)

**Enemy**:
How a Challenge appears on screen. Shown as 敵 (*teki*).
_Avoid_: Opponent, monster

**Boss**:
A larger Enemy that appears every fifth Challenge and asks the player to interpret real output. Shown as 強敵 (*kyōteki*).
_Avoid_: Mini-boss, final boss

**VS card**:
The versus intro shown before every Boss and the first step of an Incident: the Sensei against the Boss, with the Boss's billing name in English, Japanese and romaji (e.g. 台帳の竜 *daichō no ryū*, "Ledger Dragon"). About 1.2 s, skippable by tap or key; the Boss timer does not run during it. Cosmetic only.
_Avoid_: Splash, title card

**Boss outline**:
The silhouette of a named Boss on the VS card and the stage, one per billing name: Header Shōgun (crescent crest, war banner), Dependency Oni (horns, kanabō club), Changelog Ghost (no legs, wisp tail, unrolled scroll), Ledger Dragon (snout, spines, lizard tail), Signature Daimyō (huge flat kasa, winged shoulders, war fan), Repository Tengu (long nose, crow wings, feather fan). Original designs. Incident Bosses use the Header Shōgun. Cosmetic only.
_Avoid_: Boss skin, recolour

**Defeat reaction**:
How a launched Enemy leaves, chosen from its look: the straw hat flies off, the basket or bundle spills straw, the headband or mask tears loose, or it bows (お辞儀 *ojigi*) on the way out. Cosmetic only.

**Tier**:
How hard a Challenge is, from 1 (easy) to 4 (real distro packages instead of Dojo packages). Higher tiers unlock as the Run goes on.
_Avoid_: Level, difficulty setting

**Share card**:
The 1080×1080 image of a Run's result that the player can share.
_Avoid_: Screenshot, badge

**Rank**:
The grade awarded at the end of a Run: a letter plus a title, from S (RPM 将軍, *shōgun*) down to F (敗北者, *haibokusha*).
_Avoid_: Grade, score (score is the number; Rank is the verdict)

**Review scroll**:
The end-of-Run list of every Challenge with its correct answer and a one-line explanation. Shown as 巻物 (*makimono*).
_Avoid_: Summary, results, feedback

**Practice mode**:
An untimed, opt-in alternative to a Run that lasts until the player stops. It fills the Technique collection but never affects the high score or Rank. Shown as 稽古 (*keiko*).
_Avoid_: Training, tutorial, Run (a Run always ends at the third Hit)

**Continue**:
A once-per-Run second chance after the third Hit: within a 10s CONTINUE? countdown the player accepts and answers one Challenge (a Weak spot if they have any); a correct answer restores one Hit and the Run resumes. Shown as コンティニュー (*kontinyū*).
_Avoid_: Extra life, revive

**Attract mode**:
The self-playing demo that starts after ~20s idle on the title screen: it answers a few Challenges correctly with explanations, loops, and any input returns to the title. Records nothing. Shown as デモ (*demo*).
_Avoid_: Demo mode, screensaver, tutorial

**Versus**:
Two players on one device: each half of the screen answers the same Challenge, the first answer decides the point (correct takes it, wrong gives it away), first to 3 wins. Affects no high score or Technique collection. Shown as 対戦 (*taisen*); the players are 東 (*higashi*, bottom) and 西 (*nishi*, top), as in sumo.
_Avoid_: Multiplayer, PvP, 2P mode

**Diagnosis**:
A separate mode that starts from a symptom; the player picks which command to run next from 3–4 Captures, sees its real output, and finally names the root cause. Shown as 診断 (*shindan*). See ADR 0005.
_Avoid_: Troubleshooting quiz, Incident (an Incident is a Boss inside a Run)

**Symptom**:
What goes wrong at the start of a Diagnosis, before any command is run (症状 *shōjō*).

**Root cause**:
The final answer of a Diagnosis, proven by the Captures of its steps.

**Two schools**:
A separate mode that teaches where Fedora (dnf5/rpm 6) and AlmaLinux (dnf4/rpm 4) output differs. Shown as 二つの流派 (*futatsu no ryūha*). The only content exempt from the overlap rule (ADR 0006).
_Avoid_: Distro quiz, versions mode

## Progress

**High-score table**:
The local top 10 Runs: initials, score, Rank, date and the hardest Technique solved (highest tier). Shown as 番付 (*banzuke*).
_Avoid_: Leaderboard (implies online), hall of fame

**Name entry**:
Arcade-style three-letter initials typed when a Run makes the High-score table.
_Avoid_: Login, username

**Technique collection**:
The player's record of every Technique, marking which ones they have answered correctly. Shown as 目録 (*mokuroku*), the scroll of techniques a martial-arts student has been granted.
_Avoid_: Pokédex, achievements, progress

**Weak spot**:
A Technique whose most recent answer was wrong.
_Avoid_: Mistake, weakness, error

**Mastered**:
A Technique answered correctly 3 times in a row. A wrong answer turns it back into a Weak spot.
_Avoid_: Completed, unlocked, gold

## Setting

**Dojo**:
The single fictional system where every Challenge takes place, with a scripted Transaction history and planted anomalies. Shown as 道場 (*dōjō*).
_Avoid_: Server, test machine, sandbox

**Sensei**:
The Dojo's sysadmin, who reacts to the player's answers. Shown as 先生 (*sensei*).
_Avoid_: Master, teacher, guide

**Prop**:
What the Sensei holds for the current Challenge's topic (道具 *dōgu*): furoshiki bundle (Package contents), name plate (Header), brush (Changelog), chain weight (Dependencies), abacus (Transaction history), storehouse key (Repository metadata), gohei wand (Scriptlets), paper lantern (Verification), scroll staff (Signatures). Cosmetic only.
_Avoid_: Weapon, item

**Wear**:
The Sensei's headband tails lengthen and fray after each Boss cleared in a Run (up to 3 steps), and reset with the next Run. Cosmetic only.
_Avoid_: Ageing, level

**Rank outfit**:
The Sensei's belt colour, set by the best Rank on this device (F black, C brown, B green, A red, S gold). Cosmetic only.

**Kernel temple**:
The stage for every Incident (事件 *jiken*) fight: a temple with a penguin statue and server-rack lanterns. Shown as カーネル寺院 (*kāneru jiin*).
_Avoid_: Linux temple, Boss stage

## FOSS tributes (see ADR 0002)

**Tux Mentor**:
An anime-style Tux who appears after the 1st, 4th, 7th… Boss cleared in a Run, bows and gives a free hint about a Weak spot (a general tip if there is none). Shown as ペンギン師匠 (*Pengin-shishō*).
_Avoid_: Tux (the original mascot), penguin, Sensei

**GNU elder**:
An original gnu (wildebeest) hermit who hosts Practice mode and speaks a short Free Software proverb per Challenge. Shown as ヌー仙人 (*Nū-sennin*).
_Avoid_: GNU head (the FSF artwork), Stallman

**Tux mode**:
A cosmetic unlock (Konami code: keys, or swipes then two taps on the title screen) that draws the Sensei as a penguin. Remembered on the device; entering the code again turns it off. No effect on score or Rank.
_Avoid_: Cheat mode, easter egg mode

## Content

**Capture**:
The recorded output of a real `rpm` or `dnf` command run on the Dojo. Everything the player sees as command output comes from a Capture.
_Avoid_: Fixture, mock output, sample

**Example**:
One or more Captures that show a Technique in use with fuller output, opened from a card in the Review scroll. Nothing is scored on it.
_Avoid_: Demo, sample, preview

**Drift alarm**:
The weekly workflow that re-captures against the pinned and newest images and reports Challenges that no longer hold. It never changes the committed Captures.
_Avoid_: Nightly, CI capture
