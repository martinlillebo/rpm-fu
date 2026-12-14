# Diagnosis is a separate mode, not an Incident variant

**Status: Superseded/withdrawn (2026-12-14): mode removed.**

Diagnosis (診断 *shindan*) starts from a symptom ("sshd won't start") and the player picks which command to run next. Every option, right or wrong, is a Capture, and its real output is shown when chosen. A wrong command costs a Hit and 15 s, then the player picks again. After 2–3 steps the player names the root cause. Content lives in `src/content/diagnoses.ts`; the broken states are planted by `dojo/setup.sh`, and every command is read-only.

It is a mode of its own, selectable from the title screen, and not an Incident variant inside a Run.

## Considered Options

- **Incident variant**: ADR 0003 makes Incident steps self-contained Boss Challenges with one 6 × 40 rpm-only output and a timer. Diagnosis needs 3–4 outputs per step (decoys included), output from tools other than rpm (`tail`, `ls`) and real distro packages whose versions differ. It would break every Boss rule and the pacing of a Run.
- **Dedicated mode (chosen)**: untimed per step, no Run score; scored by elapsed time plus penalties and Hits.

## Consequences

- The right command's output must be identical on Fedora and AlmaLinux (ADR 0001 still holds for anything the player interprets). It may be 8 × 44 instead of 6 × 40.
- Wrong commands may print differently per distro; their output is then shown twice, labelled, as in Examples. Nothing is scored on reading it.
- Each step and the root cause carry Evidence; `checkDiagnoses` (`src/content/checkModes.ts`) runs in `npm run check:content`.
- Diagnosis does not record Techniques or Weak spots; Runs are unchanged.
- New Dojo packages (`ink-stone`, `lantern`) are installed with plain rpm before the story starts, so dnf history and the repository are unchanged.
