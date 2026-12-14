# RPM-FU!! 依存地獄の拳

*Fist of Dependency Hell.* An over-the-top arcade game that teaches you how to inspect RPM packages with `rpm` and `dnf`: package contents, Headers, Changelogs, Dependencies, Transaction history, Repository metadata, Scriptlets and Verification.

The Dependency Hell Clan has infiltrated the Dojo. Answer fast, chain your 連撃, survive three Hits.

## Play

- Phone: tap the buttons, or swipe left (嘘, false) / right (真, true).
- Keyboard: `1`–`4` for answers, `←`/`→` for swipes, `Enter` to start, `M` to mute, `B` to switch the music on or off.

## Develop

```sh
npm install
npm run dev            # local dev server
npm test               # unit tests, including the content check
npm run build          # production build in dist/
```

## Content

Every bit of command output in the game is real. It is captured from the Dojo, a scripted system built in two containers. Only Challenges that hold on both container setups are allowed (see `docs/adr/0001-*.md`):

| Image | dnf | rpm |
|---|---|---|
| `fedora:45` | dnf5 | rpm 6 |
| `almalinux:10.3` | dnf4 | rpm 4.19 |

```sh
npm run capture         # needs podman; rebuilds both Dojos, rewrites src/content/captures.json
npm run check:content   # verifies every Challenge against the Captures (also runs in CI)
npm run review:content  # writes docs/content-review.md for human review
```

- `dojo/`: package specs and the setup script that forges the Dojo
- `capture/commands.ts`: every captured command
- `src/content/challenges.ts`: the Challenge pool

Terms are defined in `GLOSSARY.md`; the agreed design is in `docs/design.md`.

## Licence

Code is MIT. Fonts in `fonts-src/` and `public/fonts/` are under the SIL Open Font License.
