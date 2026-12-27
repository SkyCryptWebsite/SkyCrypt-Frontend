import { cubicOut } from "svelte/easing";
import { prefersReducedMotion } from "svelte/motion";
import { crossfade } from "svelte/transition";

/** Slides the highlight behind the active tab to the next one. */
export const tabCrossfade = () =>
  crossfade({ duration: () => (prefersReducedMotion.current ? 0 : 300), easing: cubicOut });
