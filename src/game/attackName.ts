import type { Topic } from "../content/index.ts";
import { pick, type Rng } from "./rng.ts";

/** A word in three forms. Japanese must be real words; romaji uses Hepburn with macrons. */
interface Word {
  ja: string;
  romaji: string;
  en: string;
}

export interface AttackName {
  /** The Technique with the command name upper-cased; flags stay verbatim because their case matters. */
  technique: string;
  ja: string;
  romaji: string;
  en: string;
  /** The full shout, e.g. "RPM -qf: 奥義・所有者拳!!" */
  shout: string;
}

// Order matters: the first matching rule wins (whatrequires before requires, etc.).
const LONG_RULES: ReadonlyArray<[RegExp, Word]> = [
  [/whatrequires|whatdepends/, { ja: "逆依存", romaji: "gyaku-izon", en: "REVERSE DEPENDENCY" }],
  [/whatprovides|\bdnf\s+provides\b/, { ja: "提供者", romaji: "teikyōsha", en: "PROVIDER" }],
  [/recommends|suggests|supplements|enhances/, { ja: "弱依存", romaji: "jaku-izon", en: "WEAK DEPENDENCY" }],
  [/conflicts/, { ja: "衝突", romaji: "shōtotsu", en: "CONFLICT" }],
  [/obsoletes/, { ja: "廃止", romaji: "haishi", en: "OBSOLETION" }],
  [/requires|deplist/, { ja: "依存", romaji: "izon", en: "DEPENDENCY" }],
  [/provides/, { ja: "提供", romaji: "teikyō", en: "PROVISION" }],
  [/changelog/, { ja: "変更履歴", romaji: "henkō rireki", en: "CHANGELOG" }],
  [/triggers/, { ja: "引き金", romaji: "hikigane", en: "TRIGGER" }],
  [/scripts/, { ja: "呪文", romaji: "jumon", en: "SPELL" }],
  [/checksig/, { ja: "署名", romaji: "shomei", en: "SIGNATURE" }],
  [/verify/, { ja: "検証", romaji: "kenshō", en: "VERIFICATION" }],
  [/history\s+undo/, { ja: "取り消し", romaji: "torikeshi", en: "UNDO" }],
  [/history\s+rollback/, { ja: "巻き戻し", romaji: "makimodoshi", en: "ROLLBACK" }],
  [/history/, { ja: "履歴", romaji: "rireki", en: "HISTORY" }],
  [/--last/, { ja: "最新", romaji: "saishin", en: "LATEST" }],
  [/queryformat|--qf/, { ja: "書式", romaji: "shoshiki", en: "FORMAT" }],
  [/repoquery|repolist|\brepo\b/, { ja: "倉庫", romaji: "sōko", en: "REPOSITORY" }],
  [/\bsearch\b/, { ja: "探索", romaji: "tansaku", en: "SEARCH" }],
  [/--file\b/, { ja: "所有者", romaji: "shoyūsha", en: "OWNER" }],
  [/configfiles/, { ja: "設定", romaji: "settei", en: "CONFIG" }],
  [/docfiles/, { ja: "文書", romaji: "bunsho", en: "DOCUMENT" }],
  [/--list\b/, { ja: "中身", romaji: "nakami", en: "CONTENTS" }],
  [/--info\b|\binfo\b/, { ja: "情報", romaji: "jōhō", en: "INFORMATION" }],
  [/--all\b/, { ja: "総覧", romaji: "sōran", en: "GRAND SURVEY" }],
];

// Letters inside short flag clusters such as "-qf" or "-qlp". Case matters (-V vs -v).
const SHORT_FLAG_RULES: ReadonlyArray<[string, Word]> = [
  ["R", { ja: "依存", romaji: "izon", en: "DEPENDENCY" }],
  ["V", { ja: "検証", romaji: "kenshō", en: "VERIFICATION" }],
  ["K", { ja: "署名", romaji: "shomei", en: "SIGNATURE" }],
  ["f", { ja: "所有者", romaji: "shoyūsha", en: "OWNER" }],
  ["c", { ja: "設定", romaji: "settei", en: "CONFIG" }],
  ["d", { ja: "文書", romaji: "bunsho", en: "DOCUMENT" }],
  ["l", { ja: "中身", romaji: "nakami", en: "CONTENTS" }],
  ["i", { ja: "情報", romaji: "jōhō", en: "INFORMATION" }],
  ["a", { ja: "総覧", romaji: "sōran", en: "GRAND SURVEY" }],
];

const TOPIC_NOUNS: Record<Topic, Word> = {
  contents: { ja: "中身", romaji: "nakami", en: "CONTENTS" },
  header: { ja: "名札", romaji: "nafuda", en: "HEADER" },
  changelog: { ja: "変更履歴", romaji: "henkō rireki", en: "CHANGELOG" },
  dependencies: { ja: "依存", romaji: "izon", en: "DEPENDENCY" },
  "transaction-history": { ja: "操作履歴", romaji: "sōsa rireki", en: "TRANSACTION" },
  "repository-metadata": { ja: "倉庫", romaji: "sōko", en: "REPOSITORY" },
  scriptlets: { ja: "呪文", romaji: "jumon", en: "SPELL" },
  verification: { ja: "検証", romaji: "kenshō", en: "VERIFICATION" },
  signatures: { ja: "署名", romaji: "shomei", en: "SIGNATURE" },
};

interface Form {
  ja: (n: string) => string;
  romaji: (r: string) => string;
  en: (e: string) => string;
}

const FORMS: readonly Form[] = [
  { ja: (n) => `${n}拳`, romaji: (r) => `${r}-ken`, en: (e) => `${e} FIST` },
  { ja: (n) => `${n}の術`, romaji: (r) => `${r} no jutsu`, en: (e) => `${e} TECHNIQUE` },
  { ja: (n) => `${n}の型`, romaji: (r) => `${r} no kata`, en: (e) => `${e} KATA` },
  { ja: (n) => `${n}旋風脚`, romaji: (r) => `${r} senpūkyaku`, en: (e) => `${e} WHIRLWIND KICK` },
  { ja: (n) => `${n}流星拳`, romaji: (r) => `${r} ryūseiken`, en: (e) => `${e} METEOR FIST` },
];

const PREFIXES: readonly Word[] = [
  { ja: "必殺", romaji: "hissatsu", en: "ULTIMATE" },
  { ja: "奥義", romaji: "ōgi", en: "SECRET ART" },
  { ja: "秘技", romaji: "higi", en: "HIDDEN ART" },
];

export function techniqueNoun(technique: string, topic: Topic): Word {
  for (const [re, word] of LONG_RULES) if (re.test(technique)) return word;
  const letters = technique
    .split(/\s+/)
    .filter((tok) => /^-[a-zA-Z]+$/.test(tok))
    .join("");
  for (const [letter, word] of SHORT_FLAG_RULES) if (letters.includes(letter)) return word;
  return TOPIC_NOUNS[topic];
}

/** "rpm -qf" → "RPM -qf". Only the command name is shouted; flag case is meaningful. */
export function shoutTechnique(technique: string): string {
  return technique.trim().replace(/^(\S+)/, (cmd) => cmd.toUpperCase());
}

/** Builds an over-the-top attack name from a Technique, e.g. "RPM -qf: 奥義・所有者拳!!". */
export function attackName(technique: string, topic: Topic, rng: Rng, boss = false): AttackName {
  const noun = techniqueNoun(technique, topic);
  const form = pick(FORMS, rng);
  let ja = form.ja(noun.ja);
  let romaji = form.romaji(noun.romaji);
  let en = form.en(noun.en);
  if (boss || rng() < 0.4) {
    const p = pick(PREFIXES, rng);
    ja = `${p.ja}・${ja}`;
    romaji = `${p.romaji}: ${romaji}`;
    en = `${p.en}: ${en}`;
  }
  const tech = shoutTechnique(technique);
  return { technique: tech, ja, romaji, en, shout: `${tech}: ${ja}!!` };
}
