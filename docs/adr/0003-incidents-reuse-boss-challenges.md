# Incidents reuse existing Boss Challenges as their steps

An Incident (事件 *jiken*) is a list of existing Boss Challenge ids (`src/content/incidents.ts`), not a separate content type with its own prompts and Evidence. Each step is proven by the content check like any other Challenge, so an Incident adds no new way for content to be wrong. The cost is that a step must also make sense on its own, and the same Challenge can appear both as a regular Boss and inside an Incident.

## Considered Options

- **Dedicated Incident Challenges**: steps could refer to each other ("the file you just found"), but every step would need its own Evidence path in the check and would be unusable as a regular Boss.
- **Steps with shared state** (the answer of step 1 feeds step 2): closer to a real investigation, but Captures are fixed, so the "state" would be scripted anyway.

## Consequences

- Incident steps are linked only by their Incident name and order; prompts stay self-contained.
- An Incident whose steps are not all in the pool is skipped and a regular Boss is shown instead.
- Step commands are limited by the Boss rules (rpm only, 6 × 40, identical on both distros), which is why some steps use `--qf` instead of the spec's `rpm -q --last` and `rpm -qip`.
- All steps of one Incident share one Boss slot, so an Incident does not advance the tier and topic cadence faster than a regular Boss.
