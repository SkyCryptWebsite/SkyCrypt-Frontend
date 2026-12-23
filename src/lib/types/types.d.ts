export type StatsData = {
  [key: string]: {
    name: string;
    nameLore: string;
    nameShort?: string;
    nameTiny: string;
    symbol: string;
    suffix?: string;
    color: string;
    percent?: boolean;
  };
};

export type ItemStats = {
  [key in StatName]?: number;
};

// Typed from one icon: importing the "@lucide/svelte" root adds ~4,700 files to every type-aware lint and type check.
export type LucideIcon = typeof import("@lucide/svelte/icons/link").default;
