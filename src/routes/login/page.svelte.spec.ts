import { toast } from "svelte-sonner";
import { beforeEach, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Login from "./+page.svelte";

type Widget = { onerror: (error: Error) => void; onSolve: (token: string) => void };
const { widgets, social } = vi.hoisted(() => ({ widgets: [] as Widget[], social: vi.fn() }));
vi.mock("$app/env/public", () => ({ PUBLIC_TURNSTILE_SITE_KEY: "key" }));
vi.mock("$app/state", () => ({ page: { url: new URL("https://sky.shiiyu.moe/login") } }));
vi.mock("$src/lib/shared/auth-client", () => ({ authClient: { signIn: { social } } }));
vi.mock("@better-captcha/svelte/provider/turnstile", () => ({
  default: (_anchor: unknown, widget: Widget) => void widgets.push(widget)
}));

beforeEach(() => {
  widgets.length = 0;
});

it("shows why signing in failed and asks for a new captcha token", async () => {
  const error = vi.spyOn(toast, "error");
  const screen = await render(Login);
  const button = screen.getByRole("button", { name: "Continue with Discord" });
  for (const [index, fail] of [
    () => social.mockResolvedValueOnce({ error: { message: "Captcha verification failed" } }),
    () => social.mockRejectedValueOnce(new TypeError("Failed to fetch"))
  ].entries()) {
    fail();
    widgets[index].onSolve(`token-${index}`);
    await button.click();
    await expect.poll(() => error.mock.calls.length).toBe(index + 1);
    await expect.poll(() => widgets.length).toBe(index + 2);
    await expect.element(button).toBeDisabled();
  }
  expect(error.mock.calls[0]?.[0]).toBe("Captcha verification failed");
  expect(social.mock.calls.map(([{ fetchOptions }]) => fetchOptions.headers["x-captcha-response"])).toEqual([
    "token-0",
    "token-1"
  ]);
});

it("drops the captcha error once a later attempt works", async () => {
  const screen = await render(Login);
  widgets[0].onerror(new Error("Network"));
  await expect.element(screen.getByText(/Captcha failed to load/)).toBeVisible();
  widgets[0].onSolve("token");
  await expect.element(screen.getByText(/Captcha failed to load/)).not.toBeInTheDocument();
});
