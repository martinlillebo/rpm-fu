# RPM-FU!! 依存地獄の拳: design

Agreed design. See `GLOSSARY.md` for terms and `docs/adr/` for hard-to-reverse decisions.

## Game

- Phone-first browser arcade game that teaches inspecting packages with `rpm`/`dnf`. Desktop works by keyboard.
- Audience: somewhere between RHCSA-style exam prep and "fun for 30 seconds".
- **Run (試合)**: survival until 3 Hits. A Hit is a wrong answer or a timeout.
- Every Challenge has its own countdown:
  - "Which technique?" and swipe: 10s at the start, shrinking towards 5s as the Run goes on.
  - Boss ("Read the scroll"): 15s.
- A Boss (強敵) appears every 5th Challenge.
- The first 3 Challenges are always tier 1 (easy).
- Topics unlock in order: package contents → header → changelog → dependencies → transaction history → repository metadata → scriptlets → verification.
- No Challenge repeats within a Run.
- Formats:
  - **Which technique?**: prompt plus 4 buttons (one answer, 3 decoys, shuffled). Keys `1`–`4`.
  - **Swipe of judgement**: a statement; swipe right = 真 (true), left = 嘘 (false). Keys `←`/`→`. Both labels always visible.
  - **Read the scroll** (Boss): real rpm output plus a question with 4 buttons.
- Scoring:
  - 100 per correct answer, 500 per Boss.
  - Combo (連撃) multiplier ×(1 + combo/5), capped at ×4.
  - Speed bonus up to +50% when answering in the first third of the timer.
- Rank: a letter plus a title.

  | Rank | Title |
  |---|---|
  | S | RPM 将軍 (shōgun) |
  | A | 侍 (samurai) |
  | B | 弟子 (deshi) |
  | C | 素人 (shirōto) |
  | F | 敗北者 (haibokusha) |

  Thresholds will be tuned after playtesting.
- Learning:
  - When the player takes a Hit, the correct answer flashes for about 1s.
  - The Review scroll (巻物) at the end lists every Challenge with the correct answer and a one-line explanation. Tapping a card opens an Example: the Technique in use, with fuller output (both distros, labelled, when they differ).
- Text limits:
  - Prompt at most ~10 words.
  - Buttons at most 28 characters.
  - Boss output at most 6 lines × 40 columns, never truncated.
  - No story screens. Lore appears only as one-line Enemy taunts.
- Japanese on screen (big kanji, small romaji underneath):

  | Moment | On screen |
  |---|---|
  | Start of a Run | 始め! hajime! |
  | Correct answer | 一本! ippon! |
  | Hit | 未熟者! mijukumono! |
  | Run over | 敗北 haiboku |

  Also: 試合 shiai, 技 waza, 連撃 rengeki, 強敵 kyōteki, 巻物 makimono, 先生 sensei, 道場 dōjō, 敵 teki.
- Tone: a tribute to shōnen anime and arcade games, using correct Japanese. No accent or broken-English jokes.
- Setting: the Dojo (道場), a fictional system with a scripted Transaction history and planted anomalies. The Sensei (先生) is its sysadmin, and the Dependency Hell Clan are the Enemies.

## Content

- All command output is a Capture from real containers: `fedora:45` (dnf5, rpm 6) and `almalinux:10.3` (dnf4, rpm 4.19). Both are set up by the same Dojo script (`dojo/`).
- A Challenge is valid only if its Evidence holds on both distros (ADR 0001).
- dnf output is never interpreted by the player. Only rpm output appears in Boss Challenges.
- Captures run locally (`npm run capture`), and the results are committed to `src/content/captures.json`. CI never runs podman.

## Tech

- TypeScript + Vite. HTML/CSS for the interface, plus one full-screen canvas for effects.
- Sound effects and music (title, fight, Boss, game over) are generated with Web Audio after the "PRESS START" tap. There are no audio files. Music has its own on/off toggle.
- Fonts (OFL), cut down to the characters the game uses:
  - Dela Gothic One for kanji and attack names
  - JetBrains Mono for commands and output
- Characters are inline SVG silhouettes: the Sensei, a ninja Enemy in colour variants, and a larger Boss.
- Accessibility:
  - At most 3 flashes per second.
  - With `prefers-reduced-motion`: no screen shake and no full-screen flashes.
- No analytics and no external requests. The high score is stored in localStorage. The share button uses the Web Share API (text plus URL), with a clipboard fallback.
- Tests:
  - Vitest unit tests for the Run state, scoring and Rank.
  - `npm run check:content` enforces the ADR and the text limits in CI.
- Deployed to GitHub Pages from the `rpm-fu` repo (`base: /rpm-fu/`). MIT licence.
