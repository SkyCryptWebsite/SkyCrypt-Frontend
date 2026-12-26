import { stylingGroup, type InferSettings, type OptionGroup } from "../default/schema";

export const leaderboardsCardSchema = [
  {
    groupName: "Visibility Options",
    options: [
      { key: "showMinecraftName", label: "Show Name", type: "checkbox", defaultValue: false },
      { key: "showSummary", label: "Show Summary", type: "checkbox", defaultValue: true }
    ]
  },
  stylingGroup
] as const satisfies readonly OptionGroup[];

export type LeaderboardsCardSettings = Partial<InferSettings<typeof leaderboardsCardSchema>>;
