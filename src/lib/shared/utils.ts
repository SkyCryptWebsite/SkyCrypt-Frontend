export { cn } from "cn";
import { cubicOut } from "svelte/easing";
import { prefersReducedMotion } from "svelte/motion";
import type { TransitionConfig } from "svelte/transition";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, "child"> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, "children"> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };

type FlyAndScaleParams = {
  y?: number;
  x?: number;
  start?: number;
  duration?: number;
};

/**
 * @param {Element} node The element to animate
 * @param {FlyAndScaleParams} params The parameters for the animation
 * @returns {TransitionConfig} The transition configuration
 */
export const flyAndScale = (
  node: Element,
  params: FlyAndScaleParams = { y: 8, x: 0, start: 0.95, duration: 150 }
): TransitionConfig => {
  const style = getComputedStyle(node);
  const transform = style.transform === "none" ? "" : style.transform;

  const scaleConversion = (valueA: number, scaleA: [number, number], scaleB: [number, number]) => {
    const [minA, maxA] = scaleA;
    const [minB, maxB] = scaleB;

    const percentage = (valueA - minA) / (maxA - minA);
    const valueB = percentage * (maxB - minB) + minB;

    return valueB;
  };

  const styleToString = (style: Record<string, number | string | undefined>): string => {
    return Object.keys(style).reduce((str, key) => {
      if (style[key] === undefined) return str;
      return str + key + ":" + style[key] + ";";
    }, "");
  };

  return {
    duration: params.duration ?? 200,
    delay: 0,
    css: (t) => {
      // Reduced motion keeps the fade but drops the movement.
      const still = prefersReducedMotion.current;
      const y = still ? 0 : scaleConversion(t, [0, 1], [params.y ?? 5, 0]);
      const x = still ? 0 : scaleConversion(t, [0, 1], [params.x ?? 0, 0]);
      const scale = still ? 1 : scaleConversion(t, [0, 1], [params.start ?? 0.95, 1]);

      return styleToString({
        transform: transform + "translate3d(" + x + "px, " + y + "px, 0) scale(" + scale + ")",
        opacity: t
      });
    },
    easing: cubicOut
  };
};

/** Sets `?v=` to the current time, so browsers and CDNs fetch the file again when it changed under the same URL. */
export const bustCache = (url: string) => {
  const busted = new URL(url);
  busted.searchParams.set("v", String(Date.now()));
  return busted.href;
};

/**
 * `onerror` for `<svelte:boundary>`s that lazy-load: drops the content like a failed `{#await}` block did and leaves
 * the error to the `unhandledrejection` reporter in hooks.client.ts.
 */
export const reportBoundaryError = (error: unknown) => void Promise.reject(error);
