export type ItemStats = {
  [key in StatName]?: number;
};

// Typed from one icon: importing the "@lucide/svelte" root adds ~4,700 files to every type-aware lint and type check.
export type LucideIcon = typeof import("@lucide/svelte/icons/link").default;
