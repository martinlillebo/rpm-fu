# RPM-FU!! 依存地獄の拳: design

Agreed design. See `GLOSSARY.md` for terms and `docs/adr/` for hard-to-reverse decisions.

## Game

- Phone-first browser arcade game that teaches inspecting packages with `rpm`/`dnf`. Desktop works by keyboard.
- Audience: somewhere between RHCSA-style exam prep and "fun for 30 seconds".
- **Run (試合)**: survival until 3 Hits. A Hit is a wrong answer or a timeout.
- Every Challenge has its own countdown:
  - "Which technique?" and swipe: 10s at the start, shrinking towards 5s as the Run goes on.
  - Boss ("Read the scroll"): 15s.
  - Tier 4: at least 7s.
  - Typing Challenge: 8s + 0.3s per character of the command, at most 20s.
  - Returning to the tab gives a 600ms grace before the countdown resumes.
- A Boss (強敵) appears every 5th Challenge. Every other Boss is an Incident (事件 *jiken*): 2–3 linked Boss Challenges about one event, each with the Boss timer. A Hit does not end the investigation.
- Tiers:
  - The first 3 Challenges are tier 1 (easy).
  - Tier 2 from the 4th, tier 3 from the 11th.
  - Tier 4 (real distro packages, ADR 0004) after the third Boss.
- Topics unlock in order: package contents → header → changelog → dependencies → transaction history → repository metadata → scriptlets → verification.
- No Challenge repeats within a Run.
- Formats:
  - **Which technique?**: prompt plus 4 buttons (one answer, 3 decoys, shuffled). Keys `1`–`4`.
  - **Swipe of judgement**: a statement; swipe right = 真 (true), left = 嘘 (false). Keys `←`/`→`. Both labels always visible.
  - **Read the scroll** (Boss): real rpm output plus a question with 4 buttons.
  - **Typing Challenge** (書道 *shodō*), desktop only (`(pointer: fine) and (hover: hover)`): by tier 50% / 40% / 25% / 20% of full-command Challenges (`RULES.typingRate`), never a Boss. Whitespace and short-flag order are normalised; long options are accepted only when listed and captured.
- Scoring:
  - 100 per correct answer, 500 per Boss.
  - Combo (連撃) multiplier ×(1 + combo/5), capped at ×4.
  - Speed bonus up to +50% when answering in the first third of the timer.
  - An Incident solved without a Hit doubles its last step's points.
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
- Progress (localStorage only):
  - Technique collection (目録 *mokuroku*): every Technique marked unseen, Weak spot, learned or Mastered (correct 3 times in a row). Reached from the title and Run over screens.
  - About 1 in 5 regular Challenges is drawn from a Weak spot.
- **Practice mode** (稽古 *keiko*): from the title screen, "All" or "Weak spots". No timer, Hits never end it, explanation after every answer. Fills the Technique collection; no score, Rank or Bosses defeated.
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

  Also: 事件 jiken, 稽古 keiko, 書道 shodō, 目録 mokuroku, 試合 shiai, 技 waza, 連撃 rengeki, 強敵 kyōteki, 巻物 makimono, 先生 sensei, 道場 dōjō, 敵 teki.
- Tone: a tribute to shōnen anime and arcade games, using correct Japanese. No accent or broken-English jokes.
- Setting: the Dojo (道場), a fictional system with a scripted Transaction history and planted anomalies. The Sensei (先生) is its sysadmin, and the Dependency Hell Clan are the Enemies.

## Content

- All command output is a Capture from real containers: `fedora:45` (dnf5, rpm 6) and `almalinux:10.3` (dnf4, rpm 4.19). Both are set up by the same Dojo script (`dojo/`).
- A Challenge is valid only if its Evidence holds on both distros (ADR 0001).
- dnf output is never interpreted by the player. Only rpm output appears in Boss Challenges.
- Captures run locally (`npm run capture`), and the results are committed to `src/content/captures.json`. CI never runs podman.

## Tech

- TypeScript + Vite. HTML/CSS for the interface, plus one full-screen canvas for effects.
- Sound effects and music (title, four fight tracks rotating per Run (fight, fight2, raijin, kaze), kick sounds, Boss, game over, victory) are generated with Web Audio after the "PRESS START" tap. There are no audio files. Music has its own on/off toggle.
- Fonts (OFL), cut down to the characters the game uses:
  - Dela Gothic One for kanji and attack names
  - JetBrains Mono for commands and output
- Characters are inline cel-shaded SVG figures: the Sensei (arms folded), ninja Enemies whose look (straw hat kasa, hood, headband or half mask; palette; katana on the back) is chosen per Challenge so consecutive Enemies differ, and a larger Boss. Enemies have a light rim. Mascots follow ADR 0002.
- Animation: every attack is two poses (wind-up, strike) with hard cuts, then impact freeze and launch. Travel is speed lines plus an instant reposition. After an answer the explanation is held long enough to read (longer after a Typing Challenge).
- Accessibility:
  - At most 3 flashes per second.
  - With `prefers-reduced-motion`: no screen shake and no full-screen flashes.
- No analytics and no external requests. The high score is stored in localStorage. The share button draws a 1080×1080 Share card (Rank, score, max Combo, Bosses defeated, URL) and shares it as a file with the Web Share API, falling back to a download, then to the text share.
- Tests:
  - Vitest unit tests for the Run state, scoring and Rank.
  - `npm run check:content` enforces the ADR and the text limits in CI, including that every accepted typed command has its own Capture.
  - A weekly Drift alarm workflow re-captures against the pinned and newest images and reports broken Challenges in one issue. It never commits.
- Deployed to GitHub Pages from the `rpm-fu` repo (`base: /rpm-fu/`). MIT licence.
