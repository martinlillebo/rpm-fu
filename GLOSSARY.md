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

**Rank**:
The grade awarded at the end of a Run: a letter plus a title, from S (RPM 将軍, *shōgun*) down to F (敗北者, *haibokusha*).
_Avoid_: Grade, score (score is the number; Rank is the verdict)

**Review scroll**:
The end-of-Run list of every Challenge with its correct answer and a one-line explanation. Shown as 巻物 (*makimono*).
_Avoid_: Summary, results, feedback

**Practice mode**:
An untimed, opt-in alternative to a Run that lasts until the player stops. It fills the Technique collection but never affects the high score or Rank. Shown as 稽古 (*keiko*).
_Avoid_: Training, tutorial, Run (a Run always ends at the third Hit)

## Progress

**Technique collection**:
The player's record of every Technique, marking which ones they have answered correctly. Shown as 目録 (*mokuroku*), the scroll of techniques a martial-arts student has been granted.
_Avoid_: Pokédex, achievements, progress

**Weak spot**:
A Technique whose most recent answer was wrong.
_Avoid_: Mistake, weakness, error

## Setting

**Dojo**:
The single fictional system where every Challenge takes place, with a scripted Transaction history and planted anomalies. Shown as 道場 (*dōjō*).
_Avoid_: Server, test machine, sandbox

**Sensei**:
The Dojo's sysadmin, who reacts to the player's answers. Shown as 先生 (*sensei*).
_Avoid_: Master, teacher, guide

## Content

**Capture**:
The recorded output of a real `rpm` or `dnf` command run on the Dojo. Everything the player sees as command output comes from a Capture.
_Avoid_: Fixture, mock output, sample

**Example**:
One or more Captures that show a Technique in use with fuller output, opened from a card in the Review scroll. Nothing is scored on it.
_Avoid_: Demo, sample, preview
