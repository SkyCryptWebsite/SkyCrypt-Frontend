export { cn } from "tailwind-variants";
import { cubicOut } from "svelte/easing";
import { prefersReducedMotion } from "svelte/motion";
import type { TransitionConfig } from "svelte/transition";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, "child"> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, "children"> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };

export const flyAndScale = (node: Element): TransitionConfig => {
  const { transform } = getComputedStyle(node);
  const base = transform === "none" ? "" : transform;

  return {
    duration: 150,
    easing: cubicOut,
    // Reduced motion keeps the fade but drops the movement.
    css: (t) =>
      prefersReducedMotion.current
        ? `opacity:${t}`
        : `opacity:${t};transform:${base} translate3d(0, ${(1 - t) * 8}px, 0) scale(${0.95 + 0.05 * t})`
  };
};

/** Sets `?v=` to the current time, so browsers and CDNs fetch the file again when it changed under the same URL. */
export const bustCache = (url: string) => {
  const busted = new URL(url);
  busted.searchParams.set("v", String(Date.now()));
  return busted.href;
};

/** Drops the content and leaves the error to the `unhandledrejection` reporter in hooks.client.ts. */
export const reportBoundaryError = (error: unknown) => void Promise.reject(error);
