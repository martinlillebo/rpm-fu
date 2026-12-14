# Simulated output, captured from real systems, limited to the dnf4/dnf5 and rpm 4/6 overlap

The game must run in a phone browser in under 30 seconds of attention, so it does not execute `rpm` or `dnf`. Players choose answers based on simulated output instead. To keep that output honest, it is captured from real containers at build time, never hand-written. Challenges are limited to commands and answers that behave the same in both dnf4/rpm 4 (RHEL-family) and dnf5/rpm 6 (Fedora). Players then learn something that is true on both, and nobody has to maintain per-version variants.

## Considered Options

- **Real execution in a container behind a local backend**: authentic, but needs podman and a server, and doesn't work on a phone.
- **Hand-written simulated output**: quicker to start, but drifts from the real tools and teaches subtle falsehoods.
- **Version-specific challenges (dnf5-only or dnf4-only)**: more content, but the player can't tell which version a fact applies to.

## Consequences

- dnf output is never shown for the player to interpret, because its format differs between dnf4 and dnf5. dnf appears only in challenges about which command to use. Interpreting output is limited to rpm output.
- Examples in the Review scroll may show dnf output, because nothing is scored on them. When the two distros print different output, both are shown and labelled by version.
- Captured output must be regenerated when either distribution changes its tools.
