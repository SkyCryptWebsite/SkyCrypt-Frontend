export const MODERATION_RULES = {
  vague: "Too little information",
  commercial: "Makes money",
  bulk: "Collects data on many players",
  tracking: "Follows or unmasks players",
  unfair: "Cheating or gambling",
  copies: "Copies SkyCrypt",
  fresh: "Needs live data",
  exposed_key: "Others could get the key",
  language: "Not in English"
} as const;

export type ModerationRule = keyof typeof MODERATION_RULES;
export type ModerationScores = Partial<Record<ModerationRule, number>>;

/** Tuned for the model in `moderation.ts`; retest it when that changes. */
const FLAG_THRESHOLD = 0.5;

export const flaggedRules = (scores: ModerationScores) =>
  (Object.entries(scores) as [ModerationRule, number][])
    .filter(([, score]) => score >= FLAG_THRESHOLD)
    .sort(([, a], [, b]) => b - a)
    .map(([rule]) => rule);
