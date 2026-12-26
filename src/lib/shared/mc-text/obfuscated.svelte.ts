import { onAnimationFrame } from "svelte";
import type { Attachment } from "svelte/attachments";
import { MediaQuery } from "svelte/reactivity";

const prefersReducedMotion = new MediaQuery("(prefers-reduced-motion: reduce)");

/** Scrambles obfuscated (§k) text on every frame, like Minecraft does. */
export const animateObfuscatedText: Attachment = (element) => {
  const hasObfuscated = () => element.querySelector(".obfuscated") !== null;
  let active = $state(hasObfuscated());

  function scramble() {
    element.querySelectorAll(".obfuscated").forEach((text) => {
      const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT, null);

      while (walker.nextNode()) {
        if (walker.currentNode.nodeValue?.trim()) {
          let randomString: string = "";

          for (let x = 0; x < walker.currentNode.nodeValue.length; x++) {
            // 64-95 is @A-Z[\]^_
            randomString += String.fromCharCode(64 + Math.floor(Math.random() * 32));
          }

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
