# AGENTS.md

RPM-FU!!, a phone-first arcade game that teaches rpm/dnf package inspection.

- **Terms**: `GLOSSARY.md` is the vocabulary. In conversation, specs and code, name game concepts by their English glossary term, optionally followed by the Japanese name: "Technique collection (目録 mokuroku)", never the Japanese alone.
- **Design and decisions**: `docs/design.md` is the agreed design; `docs/adr/` explains choices that look surprising (read ADR 0001 before touching content); `docs/spec-next.md` is the agreed backlog with its open decisions.
- **Content truth**: command output comes only from `npm run capture` (podman, both distros). Every Challenge carries Evidence, and `npm run check:content` must pass on Fedora and AlmaLinux alike.
- **Japanese text**: use real, correct Japanese with Hepburn romaji (macrons: ō, ū). The tone is a tribute to shōnen anime and arcade tropes and never makes fun of people.
