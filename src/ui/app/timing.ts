export const TIMING = {
  hajimeMs: 1000,
  bossIntroMs: 1300,
  /** Minimum hold after a correct answer; the defeat animation usually takes longer. */
  ipponMs: 1000,
  bossIpponMs: 1500,
  /** The correct answer stays highlighted this long after a Hit. */
  hitMs: 2000,
  /** Extra hold on a Typing Challenge so the full command can be read. */
  typingExtraMs: 1200,
  typingHitExtraMs: 2000,
  haibokuMs: 1800,
  tabReturnGraceMs: 600,
  /** Minimum time the Tux Mentor stays unless tapped away; longer hints stay longer (mentor.ts). */
  mentorMs: 5000,
} as const;
