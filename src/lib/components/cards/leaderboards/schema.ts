import type { OptionGroup } from "../default/schema";

export const leaderboardsCardSchema = [
  {
    groupName: "Visibility Options",
    options: [
      { key: "showMinecraftName", label: "Show Name", type: "checkbox", defaultValue: false },
      { key: "showSummary", label: "Show Summary", type: "checkbox", defaultValue: true }
    ]
  },
  {
    groupName: "Styling",
    options: [
      { key: "border", label: "Enable Border", type: "checkbox", defaultValue: false },
      { key: "borderColor", label: "Border Color", type: "color", defaultValue: "#ffffff" }
    ]
  }
] as const satisfies readonly OptionGroup[];

export type LeaderboardsCardSettings = {
  showMinecraftName?: boolean;
  showSummary?: boolean;
  border?: boolean;
  borderColor?: string;
};
