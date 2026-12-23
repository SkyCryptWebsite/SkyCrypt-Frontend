import { onAnimationFrame } from "svelte";
import type { Attachment } from "svelte/attachments";
import { MediaQuery } from "svelte/reactivity";
import { randomRange } from "#lib/shared/mc-text/parser/utils";

// Respect user's accessibility preferences
const prefersReducedMotion = new MediaQuery("(prefers-reduced-motion: reduce)");

/**
 * Svelte attachment that creates a scrambled text animation effect for obfuscated text. This mimics Minecraft's
 * obfuscated text formatting (§k) by continuously randomizing the characters while preserving the original text length
 * and structure.
 *
 * @see {@link https://svelte.dev/docs/svelte/@attach}
 */
export const animateObfuscatedText: Attachment = (element) => {
  const hasObfuscated = () => element.querySelector(".obfuscated") !== null;
  let active = $state(hasObfuscated());

  function scramble() {
    element.querySelectorAll(".obfuscated").forEach((text) => {
      // Create a TreeWalker to traverse only text nodes within the obfuscated element
      // This allows us to modify text content while preserving HTML structure
      const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT, null);

      // Iterate through each text node
      while (walker.nextNode()) {
        // Only process text nodes that have actual content (not just whitespace)
        if (walker.currentNode.nodeValue?.trim()) {
          let randomString: string = "";

          // Generate random characters for each character in the original text
          // This preserves the length and spacing of the original text
          for (let x = 0; x < walker.currentNode.nodeValue.length; x++) {
            // Generate random ASCII characters in range 64-95 (@A-Z[\]^_)
            // This range includes uppercase letters and some symbols, mimicking Minecraft
            randomString += String.fromCharCode(randomRange(64, 95));
          }

          // Replace the original text with scrambled characters
          walker.currentNode.nodeValue = randomString;
        }
      }
    });
  }

  // Scrambling only rewrites text nodes, which a childList observer ignores, so this doesn't retrigger itself.
  const observer = new MutationObserver(() => {
    active = hasObfuscated();
  });
  observer.observe(element, { childList: true, subtree: true });

  $effect(() => {
    if (active && !prefersReducedMotion.current) onAnimationFrame(scramble);
  });

  return () => observer.disconnect();
};
