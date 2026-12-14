import type { Challenge, Evidence } from "./types.ts";

// Reading rpm -V output, step by step: silence, dots, the 9 test columns (S M 5 D L U G T P),
// '?', the attribute marker (c, d, ...) and 'missing', then "which command did this?".

function swipe(
  id: string,
  tier: 1 | 2,
  statement: string,
  truth: boolean,
  explanation: string,
  evidence: Evidence[],
): Challenge {
  return {
    id: `verify-read-${id}`,
    format: "swipe",
    topic: "verification",
    tier,
    technique: "rpm -V",
    statement,
    truth,
    explanation,
    evidence,
  };
}

export const VERIFY_READING_CHALLENGES: Challenge[] = [
  // 1. Silence
  swipe(
    "silence-tanto",
    1,
    "rpm -V tanto prints nothing. Its files match.",
    true,
    "No output and exit 0: every test passed for every file.",
    [{ capture: "verify-tanto", exitCode: 0, notContains: ["tanto"] }],
  ),
  swipe(
    "silence-broken",
    1,
    "No output from rpm -V means it failed to run.",
    false,
    "Silence is good news: nothing differs from the database.",
    [{ capture: "verify-dojo-scroll", exitCode: 0 }],
  ),

  // 2. One column per test, dots
  swipe(
    "dot",
    1,
    "A dot in rpm -V output means 'this test passed'.",
    true,
    ".M....... : only the 2nd test (M) failed; every dot matched.",
    [{ capture: "verify-smoke-bomb", exitCode: 1, contains: [".M......."] }],
  ),
  swipe(
    "nine",
    1,
    "Each of the 9 columns is one separate test.",
    true,
    "Order: S M 5 D L U G T P. A letter in a column = that test failed.",
    [{ capture: "verify-dummy-caps", contains: ["........P"] }],
  ),
  swipe(
    "count",
    2,
    "S.5....T. means three tests failed.",
    true,
    "Three letters: Size, digest (5), mtime (T). The six dots passed.",
    [{ capture: "verify-katana", exitCode: 1, contains: ["S.5....T."] }],
  ),

  // 3. The letters
  swipe(
    "S",
    1,
    "S means the file size differs.",
    true,
    "S = Size, the 1st column.",
    [{ capture: "verify-dummy-size", contains: ["S.5......"] }],
  ),
  swipe(
    "M",
    1,
    "M means the file was moved.",
    false,
    "M = Mode: permissions or file type. A moved file shows 'missing'.",
    [{ capture: "verify-dummy-mode", contains: [".M......."] }],
  ),
  swipe(
    "5",
    1,
    "5 means five tests failed.",
    false,
    "5 = digest (once MD5) of the content. One column, one test.",
    [{ capture: "verify-dummy-digest", contains: ["..5......"] }],
  ),
  swipe(
    "D",
    2,
    "D checks device numbers of device files.",
    true,
    "D = Device major/minor. Rare: only /dev-style files have them.",
    [],
  ),
  swipe(
    "L",
    2,
    "L means a symlink now points elsewhere.",
    true,
    "L = readLink: the link target differs.",
    [{ capture: "verify-dummy-link", contains: ["....L...."] }],
  ),
  swipe(
    "U",
    1,
    "U means the file is unreadable.",
    false,
    "U = User (owner). G is the group next to it.",
    [{ capture: "verify-dummy-owner", contains: [".....U..."] }],
  ),
  swipe(
    "G",
    1,
    "G means the group owner changed.",
    true,
    "G = Group, the 7th column.",
    [{ capture: "verify-dummy-group", contains: ["......G.."] }],
  ),
  swipe(
    "T",
    1,
    "T alone means only the timestamp changed.",
    true,
    "T = mTime. No S, no 5: the content is the same.",
    [{ capture: "verify-dummy-mtime", contains: [".......T."] }],
  ),
  swipe(
    "P",
    2,
    "P means file capabilities changed.",
    true,
    "P = caPabilities (setcap), the 9th and last column.",
    [{ capture: "verify-dummy-caps", contains: ["........P"] }],
  ),
  swipe(
    "order",
    2,
    "Column order: SM5DLUGTP.",
    true,
    "Size, Mode, digest, Device, Link, User, Group, mTime, caPabilities.",
    [
      { capture: "verify-dummy-size", contains: ["S.5"] },
      { capture: "verify-dummy-caps", contains: ["........P"] },
    ],
  ),

  // 4. '?'
  swipe(
    "question",
    2,
    "A ? means the test could not be run.",
    true,
    "e.g. no permission to read the file, so its digest is unknown.",
    [{ capture: "verify-naginata-nobody", contains: ["?"] }],
  ),

  {
    id: "verify-read-question-boss",
    format: "scroll",
    topic: "verification",
    tier: 2,
    technique: "rpm -V",
    capture: "verify-naginata-nobody",
    prompt: "Run as user nobody. What does the ? mean?",
    answer: "Digest could not be read",
    decoys: [
      "Digest changed",
      "Digest is unknown to rpm",
      "Size could not be read",
    ],
    explanation:
      "naginata.conf is 0600 root: nobody can't read it, so the 5 test can't run. Size (stat) still can.",
    evidence: [
      {
        capture: "verify-naginata-nobody",
        exitCode: 1,
        contains: [".M?......  c /etc/naginata.conf"],
      },
    ],
  },

  // 5. Attribute marker and 'missing'
  swipe(
    "no-c",
    2,
    "No marker before /usr/bin/kusarigama: it is not a config file.",
    true,
    "A blank marker = a normal file. Edited programs are alarming!",
    [
      {
        capture: "verify-kusarigama",
        exitCode: 1,
        contains: ["S.5......    /usr/bin/kusarigama"],
      },
    ],
  ),
  swipe(
    "missing",
    1,
    "'missing' means the file is gone from disk.",
    true,
    "It replaces the 9 columns: there is nothing left to test.",
    [
      {
        capture: "verify-dummy-gone",
        contains: ["missing     /usr/share/dummy/gone"],
      },
    ],
  ),

  // 6. Which command did this?
  swipe(
    "chmod",
    1,
    ".M....... is what chmod leaves behind.",
    true,
    "chmod changes the mode only.",
    [{ capture: "verify-smoke-bomb", exitCode: 1, contains: [".M......."] }],
  ),
  swipe(
    "chown",
    1,
    ".....U... is what chmod leaves behind.",
    false,
    "U = owner: that's chown. chmod shows as M.",
    [{ capture: "verify-dummy-owner", contains: [".....U..."] }],
  ),
  swipe(
    "touch",
    1,
    ".......T. is what touch leaves behind.",
    true,
    "touch only moves the mtime.",
    [{ capture: "verify-dummy-mtime", contains: [".......T."] }],
  ),
  swipe(
    "edit",
    2,
    "S.5 means someone only ran touch.",
    false,
    "Size and digest changed: the content was edited (echo >>, sed...).",
    [{ capture: "verify-dummy-size", contains: ["S.5......"] }],
  ),
];
