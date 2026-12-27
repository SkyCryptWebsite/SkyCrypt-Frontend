import { untrack } from "svelte";

/** Runs a test body where `$effect` is allowed, then cleans up. */
export const inEffectRoot = (run: () => void) => $effect.root(() => untrack(run))();
