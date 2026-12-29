export const MODERATION_RULES = {
  vague: "Too little information",
  commercial: "Makes money",
  bulk: "Collects data on many players",
  tracking: "Follows or unmasks players",
  unfair: "Cheating or gambling",
  copies: "Copies SkyCrypt",
  fresh: "Needs live data",
  exposed_key: "Others could get the key",
  language: "Not in English",
  real_money: "Trades for real money",
  scam: "Scam",
  spam: "Advertising or spam",
  harassment: "Insults or threats",
  hate: "Hate",
  swearing: "Swearing",
  sexual: "Sexual",
  self_harm: "Self-harm or suicide",
  cheats: "Shares cheats or exploits",
  private_info: "Private information",
  link: "Has a link"
} as const;

export type ModerationRule = keyof typeof MODERATION_RULES;
export type ModerationScores = Partial<Record<ModerationRule, number>>;

/** Tuned for the model in `server/moderation.ts`; retest it when that changes. */
const FLAG_THRESHOLD = 0.5;
// Lower, because OpenAI's classifier scored a goodbye message that Jev missed at only 0.29.
const SELF_HARM_THRESHOLD = 0.25;

export const flaggedRules = (scores: ModerationScores) =>
  (Object.entries(scores) as [ModerationRule, number][])
    .filter(([rule, score]) => score >= (rule === "self_harm" ? SELF_HARM_THRESHOLD : FLAG_THRESHOLD))
    .sort(([, a], [, b]) => b - a)
    .map(([rule]) => rule);

/** Starting points for the note an author gets when staff deny or remove their comment. */
export const COMMENT_REMOVAL_REASONS = [
  "Please write in English, so everyone can follow along.",
  "Keep it friendly. Insults, threats and swearing aren’t allowed.",
  "Advertising and links aren’t allowed.",
  "Trading for real money, scams and cheats aren’t allowed.",
  "Don’t share private information about people."
] as const;
