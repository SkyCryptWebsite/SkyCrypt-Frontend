import { tick } from "svelte";

/** For actions that remove the focused control. The timeout lets a closing dialog try its own trigger first. */
export function restoreFocus() {
  setTimeout(() => {
    if (document.activeElement === document.body) document.getElementById("page-title")?.focus();
  });
}

/** Moves focus to the field a submit was refused for, in the open dialog unless told otherwise. */
export async function focusInvalid(container = '[role="dialog"]') {
  await tick();
  const field = document.querySelector<HTMLElement>(`${container} [aria-invalid="true"]`);
  field?.focus({ preventScroll: true });
  // The browser's own scrolling can leave the field under the sticky header.
  field?.scrollIntoView({ block: "center" });
}
