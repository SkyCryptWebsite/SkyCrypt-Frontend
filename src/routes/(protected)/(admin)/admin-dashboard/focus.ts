import { tick } from "svelte";

/**
 * Moves focus to the page title when an action removed the control that had it, e.g. Unban after unbanning. Waits for a
 * closing dialog to try its own trigger first.
 */
export function restoreFocus() {
  setTimeout(() => {
    if (document.activeElement === document.body) document.getElementById("page-title")?.focus();
  });
}

/** Moves focus to the field a dialog's submit was refused for. */
export async function focusInvalid() {
  await tick();
  document.querySelector<HTMLElement>('[role="dialog"] [aria-invalid="true"]')?.focus();
}
