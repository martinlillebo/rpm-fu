> **Dette er et vibbekoda hobbyprosjekt**
>
> Tanken her er å leke med å se hva man kan lage gjennom å gå ganske uansvarlig fram og ikke kaste et eneste blikk på koden. Så her har jeg kun jobba ut fra et par skills for å sette opp en semi-ryddig /docs-mappe som inneholder status, spec, og annet viktig som kan tas vare på mellom agentsesjoner. Også går alt arbeid gjennom sesjoner med KI-agenter, ofte mens jeg egentlig driver med andre ting, som husarbeid eller matlaging.

# RPM-FU!! 依存地獄の拳

*Fist of Dependency Hell.* An over-the-top arcade game that teaches you how to inspect RPM packages with `rpm` and `dnf`: package contents, Headers, Changelogs, Dependencies, Transaction history, Repository metadata, Scriptlets and Verification.

The Dependency Hell Clan has infiltrated the Dojo. Answer fast, chain your 連撃, survive three Hits.

<p align="center">
  <img src="docs/screenshots/title.png" alt="Title screen: the Sensei and a ninja in front of a red sun" width="300">
  <img src="docs/screenshots/fight.png" alt="Fight screen: a Challenge asking which rpm command lists every file in the katana package" width="300">
</p>

## Play

- Runs end at the third Hit. Every 5th Challenge is a Boss; every other Boss is an Incident (事件) of linked steps.
- Practice mode (稽古): untimed, all Techniques or only your Weak spots.
- Technique collection (目録): every Technique you have met, learned or Mastered.
- On desktop, some Challenges are Typing Challenges (書道): type the command.
- Share your Run as a 1080×1080 Share card.

- Phone: tap the buttons, or swipe left (嘘, false) / right (真, true).
- Keyboard: `1`–`4` for answers, type and `Enter` in a Typing Challenge, `←`/`→` for swipes, `Enter` to start, `Esc` to go back to the title, `M` to mute, `B` to switch the music on or off.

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

Overrides, used by the Drift alarm (`.github/workflows/drift.yml`, weekly; it opens or updates one issue and never commits):

```sh
RPMFU_FEDORA_IMAGE=registry.fedoraproject.org/fedora:46 \
RPMFU_ALMA_IMAGE=quay.io/almalinuxorg/almalinux:10.4 \
RPMFU_CAPTURES_OUT=/tmp/captures.json npm run capture
npm run check:content -- /tmp/captures.json   # or set RPMFU_CAPTURES_OUT
```

- `dojo/`: package specs and the setup script that forges the Dojo
- `capture/commands.ts`: every captured command
- `src/content/challenges.ts`: the Challenge pool
- `src/ui/app.ts`: screen flow and Run pacing; helpers in `src/ui/app/` (sound buttons and music, VS intro, impact effects, Tux mode, toast, timing)
- `src/ui/screens/fight.ts`: the fight screen; its parts in `src/ui/screens/fight/` (HUD, scenery and kernel temple, GNU elder, Tux Mentor, typing input, prompt and scroll)
- `src/ui/screens/{attract,continue,highScores,quiz}.ts`: arcade side modes (Attract mode, Continue, Name entry and High-score table) on a shared quiz card; pure rules in `src/game/{continue,highScores,quiz}.ts`
- `src/ui/characters/`: SVG fighters (Sensei, ninja, Boss), shared parts (skeleton and limbs, feet, palette, poses) and `ninjaLook.ts` (Enemy looks as data); `src/ui/characters.ts` re-exports them. Art changes show up in `src/ui/__snapshots__/`.
- `src/ui/choreo.ts`: fight choreography; it cues sound through an injected `ChoreoSound`
- `src/styles.css`: imports `src/styles/*.css`, one cascade layer per area; the `@layer` line there is the cascade order

Terms are defined in `GLOSSARY.md`; the agreed design is in `docs/design.md`; the backlog is in `docs/spec-next.md`.

## Licence

Code is MIT. Fonts in `fonts-src/` and `public/fonts/` are under the SIL Open Font License.
