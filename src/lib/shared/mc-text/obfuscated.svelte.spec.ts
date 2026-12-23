import { afterEach, describe, expect, it, vi } from "vitest";
import { animateObfuscatedText } from "#lib/shared/mc-text/obfuscated.svelte";

const nextFrames = async (count = 3) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};

let cleanup: (() => void) | undefined;

function attach(html: string) {
  const element = document.createElement("p");
  element.innerHTML = html;
  document.body.append(element);
  const destroy = $effect.root(() => {
    $effect(() => animateObfuscatedText(element));
  });
  cleanup = () => {
    destroy();
    element.remove();
  };
  return element;
}

afterEach(() => {
  cleanup?.();
  vi.restoreAllMocks();
});

describe("animateObfuscatedText", () => {
  it("scrambles only obfuscated text, keeps its length and stops when destroyed", async () => {
    const element = attach('<b>plain</b><span class="obfuscated">secret text</span>');
    const span = element.querySelector("span")!;
    await expect.poll(() => span.textContent).not.toBe("secret text");
    expect(span.textContent).toHaveLength("secret text".length);
    expect(element.querySelector("b")!.textContent).toBe("plain");

    cleanup?.();
    const last = span.textContent;
    await nextFrames();
    expect(span.textContent).toBe(last);
  });

  it("requests frames only while obfuscated text is present", async () => {
    const request = vi.spyOn(window, "requestAnimationFrame");
    const element = attach("<span>plain</span>");
    const idle = async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      request.mockClear();
      await new Promise((resolve) => setTimeout(resolve, 100));
      return request.mock.calls.length;
    };
    expect(await idle()).toBe(0);

    element.innerHTML = '<span class="obfuscated">secret</span>';
    await expect.poll(() => element.textContent).not.toBe("secret");

    element.innerHTML = "<span>plain</span>";
    expect(await idle()).toBe(0);
    expect(element.textContent).toBe("plain");
  });
});
