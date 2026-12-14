# Variant sets share one Challenge id

Players memorised answers by package name ("whetstone is always the missing one"). A Challenge can now carry `variants`: field overrides (capture, prompt, answer, decoys, accepts, evidence...) applied on top of the base. One version is drawn per appearance (`pickVariant`). The id stays the same, so the Technique collection, Weak spots, `seen` and Incident references are unchanged. `checkContent` expands every version and proves each one on both distros like a standalone Challenge (ADR 0001).

## Considered Options

- **Separate Challenges per package**: simple, but they count as different Challenges in selection, so the same question could appear twice in a Run, and they inflate the pool for one Technique.
- **Templated prompts filled from a package table**: compact, but Evidence would have to be generated too, and the facts differ per package (tanto is untouched, naginata.conf had its mode changed), so templates would hide real differences.

## Consequences

- A variant that changes the facts must restate `evidence` (and `accepts` for typed answers); otherwise the base Evidence is checked against the variant's options.
- Incident steps always use the base version so the story (smoke-bomb at 03:00) stays intact.
- The armoury packages (naginata, tanto, kusarigama) are installed with plain `rpm -i` after the scripted dnf history and are not in the Dojo repository, so the Transaction history and Repository metadata Captures are unchanged.
