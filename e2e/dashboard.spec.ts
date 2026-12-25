import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { expect, test, type BrowserContext } from "@playwright/test";
import postgres from "postgres";
import { STAFF_LIMIT_REASON } from "../src/lib/shared/constants/developer";
import { closeNewsroomToast } from "./newsroom-toast";
import { addSessionCookie } from "./session";

// CI sets the secret in the environment, which wins over the file.
if (existsSync(".env")) process.loadEnvFile(".env");
const { DATABASE_URL, BETTER_AUTH_SECRET } = process.env;
// These tests write to the database, so they never run against a remote one.
const local = !!DATABASE_URL && ["localhost", "127.0.0.1"].includes(new URL(DATABASE_URL).hostname);

test.describe("user dashboard", () => {
  test.skip(!local || !BETTER_AUTH_SECRET, "Needs a local DATABASE_URL and BETTER_AUTH_SECRET.");

  let sql: ReturnType<typeof postgres>;
  const created: string[] = [];

  test.beforeAll(() => {
    sql = postgres(DATABASE_URL!, { max: 2 });
  });
  test.afterAll(async () => {
    if (created.length) {
      await sql`delete from apikey where reference_id in ${sql(created)}`;
      // Sessions, requests and linked accounts are deleted along with their user.
      await sql`delete from "user" where id in ${sql(created)}`;
    }
    await sql?.end();
  });

  async function addSession(userId: string, ageInDays: number, userAgent: string | null = null) {
    const token = randomUUID();
    await sql`insert into session (id, token, user_id, expires_at, updated_at, created_at, user_agent)
      values (${randomUUID()}, ${token}, ${userId}, now() + interval '5 days', now(),
        now() - make_interval(days => ${ageInDays}), ${userAgent})`;
    return token;
  }

  async function signIn(context: BrowserContext, baseURL: string, { sessionAge = 0, developerMode = false } = {}) {
    const id = `e2e-${randomUUID()}`;
    created.push(id);
    await sql`insert into "user" (id, name, email, developer_mode)
      values (${id}, ${id}, ${`${id}@example.invalid`}, ${developerMode})`;
    const token = await addSession(id, sessionAge);
    await addSessionCookie(context, baseURL, token);
    return id;
  }

  async function approve(userId: string) {
    const id = randomUUID();
    await sql`insert into api_key_request (id, user_id, name, use_case, description, url, status, terms_accepted_at)
      values (${id}, ${userId}, 'Test project', 'tool', 'A test project', 'https://example.com', 'approved', now())`;
    return id;
  }

  test("settings work with a session older than a day, except deleting the account", async ({
    page,
    context,
    baseURL
  }) => {
    const id = await signIn(context, baseURL!, { sessionAge: 3 });
    await addSession(id, 2, "Mozilla/5.0 (Windows NT 10.0) Firefox/140.0");

    await page.goto("/dashboard/settings");
    await expect(page.getByText("This device")).toBeVisible();
    await page.getByRole("button", { name: /Sign out of Firefox on Windows/ }).click();
    await expect(page.getByText("Session signed out.")).toBeVisible();
    await expect(page.getByText("Firefox on Windows")).toBeHidden();
    expect(await sql`select id from session where user_id = ${id}`).toHaveLength(1);

    await page.getByRole("button", { name: "Delete account" }).click();
    await expect(page.getByRole("dialog", { name: "Sign in again first" })).toBeVisible();
  });

  test("deletes the account after typing DELETE", async ({ page, context, baseURL }) => {
    const id = await signIn(context, baseURL!);

    await page.goto("/dashboard/settings");
    await page.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Delete account" })).toBeDisabled();
    await dialog.getByLabel("Type DELETE to confirm").fill("DELETE");
    await dialog.getByRole("button", { name: "Delete account" }).click();
    await page.waitForURL("/");
    expect(await sql`select id from "user" where id = ${id}`).toHaveLength(0);
  });

  test("the data export leaves out staff notes", async ({ page, context, baseURL }) => {
    const id = await signIn(context, baseURL!);
    const requestId = await approve(id);
    await sql`insert into apikey (id, start, reference_id, key, enabled, metadata, created_at, updated_at)
      values (${randomUUID()}, 'e2e', ${id}, ${randomUUID()}, true, '{"note":"staff-only"}', now(), now())`;
    await sql`insert into rate_limit_request (id, user_id, api_key_request_id, requested_max, reason, status, review_note)
      values (${randomUUID()}, ${id}, ${requestId}, 900, ${STAFF_LIMIT_REASON}, 'approved', 'staff-only')`;

    await page.goto("/dashboard/settings");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download your data" }).click();
    const file = readFileSync(await (await download).path(), "utf8");
    expect(file).toContain("Test project");
    expect(file).not.toContain("staff-only");
  });

  test("turns on developer mode and keeps a new key on screen until it is copied", async ({
    page,
    context,
    baseURL
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const id = await signIn(context, baseURL!);
    await approve(id);

    await page.goto("/dashboard/developer");
    await page.getByRole("button", { name: "Turn on developer mode" }).click();
    await page.getByRole("button", { name: "Generate API key" }).click();
    const dialog = page.getByRole("dialog", { name: "Save your API key" });
    const key = await dialog.getByLabel("Your API key").inputValue();
    expect(key).toMatch(/^skycrypt_/);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Copy API key" }).click();
    await expect(page.getByText("API key copied.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Replace key" })).toBeVisible();
  });

  test("the request form needs a linked account and reports what is missing", async ({ page, context, baseURL }) => {
    const id = await signIn(context, baseURL!, { developerMode: true });
    await page.goto("/dashboard/developer");
    await expect(page.getByText("Link a Minecraft account first")).toBeVisible();

    await sql`insert into account (id, account_id, provider_id, user_id, updated_at)
      values (${id}, ${id}, 'mc-id', ${id}, now())`;
    await sql`insert into minecraft_account (account_id, uuid, username, "primary")
      values (${id}, ${randomUUID().replaceAll("-", "")}, 'E2ePlayer', true)`;
    await page.reload();
    const terms = page.getByRole("checkbox", { name: /I’ve read and agree/ });
    await terms.click();
    await expect(terms).toBeChecked();
    // The visible checkbox is a button; the form submits this hidden input.
    await expect(page.locator('input[name^="b:acceptTerms"]')).toBeChecked();
    await page.getByLabel("Project name").fill("My bot");
    const link = page.getByLabel("Website or GitHub link");
    const proof = page.getByLabel("What can you show us?");
    await link.fill("https://github.com/example");
    await link.blur();
    await expect(proof).toBeVisible();
    await link.fill("https://example.com");
    await link.blur();
    await expect(proof).toBeHidden();
    await page.getByLabel("Description").fill("Shows SkyBlock networth for members of my guild.");
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByText("Choose what you’re building.")).toBeVisible();
  });

  test("a failed Minecraft sync can be tried again", async ({ page, context, baseURL }) => {
    const id = await signIn(context, baseURL!);
    await sql`insert into account (id, account_id, provider_id, user_id, updated_at)
      values (${id}, ${id}, 'mc-id', ${id}, now())`;
    await closeNewsroomToast(page);
    await page.goto("/dashboard");
    await page.route("**/_app/remote/**/syncMinecraftAccounts*", (route) => route.abort());
    await page.getByRole("button", { name: "Sync" }).click();
    await expect(page.getByText("Couldn’t sync with MC-ID.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sync" })).toBeEnabled();
  });

  test("a heart can be chosen with the keyboard", async ({ page, context, baseURL }) => {
    const id = await signIn(context, baseURL!);
    const uuid = randomUUID().replaceAll("-", "");
    await sql`insert into account (id, account_id, provider_id, user_id, updated_at)
      values (${id}, ${id}, 'mc-id', ${id}, now())`;
    await sql`insert into minecraft_account (account_id, uuid, username, "primary") values (${id}, ${uuid}, 'E2ePlayer', true)`;
    await sql`insert into profile_emoji (uuid, emoji, entitlement_level) values (${uuid}, '❤️', 1)`;

    await page.goto("/dashboard/donator-perks");
    const trigger = page.getByRole("button", { name: "Change emoji of E2ePlayer" });
    await trigger.press("Enter");
    await expect(page.getByRole("radio", { name: "❤️" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Emoji saved for E2ePlayer.")).toBeVisible();
    await expect(trigger).toBeFocused();
    expect(await sql`select emoji from profile_emoji where uuid = ${uuid}`).toEqual([{ emoji: "🧡" }]);
    await sql`delete from profile_emoji where uuid = ${uuid}`;
  });

  test("explains why an account couldn’t be linked", async ({ page, context, baseURL }) => {
    await signIn(context, baseURL!);
    await page.goto("/dashboard?error=account_already_linked_to_different_user");
    await expect(page.getByText("already linked to another SkyCrypt user")).toBeVisible();
  });
});
