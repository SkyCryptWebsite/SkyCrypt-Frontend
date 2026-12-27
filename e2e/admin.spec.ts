import { randomUUID } from "node:crypto";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import postgres from "postgres";
import { closeNewsroomToast } from "./newsroom-toast";
import { addSessionCookie, BETTER_AUTH_SECRET, DATABASE_URL, local } from "./session";

test.describe("admin dashboard", () => {
  test.skip(!local || !BETTER_AUTH_SECRET, "Needs a local DATABASE_URL and BETTER_AUTH_SECRET.");

  let sql: ReturnType<typeof postgres>;
  const created: string[] = [];

  test.beforeAll(() => {
    sql = postgres(DATABASE_URL!, { max: 2 });
  });
  test.beforeEach(({ page }) => closeNewsroomToast(page));
  test.afterAll(async () => {
    if (created.length) {
      await sql`delete from post where author_id in ${sql(created)}`;
      await sql`delete from banner where created_by in ${sql(created)}`;
      await sql`delete from admin_audit_log where actor_id in ${sql(created)}`;
      await sql`delete from apikey where reference_id in ${sql(created)}`;
      // Sessions and requests are deleted along with their user.
      await sql`delete from "user" where id in ${sql(created)}`;
    }
    await sql?.end();
  });

  async function addUser(role: string) {
    const id = `e2e-${randomUUID()}`;
    created.push(id);
    await sql`insert into "user" (id, name, email, role) values (${id}, ${id}, ${`${id}@example.invalid`}, ${role})`;
    return id;
  }

  async function signIn(context: BrowserContext, baseURL: string, userId: string) {
    const token = randomUUID();
    await sql`insert into session (id, token, user_id, expires_at, updated_at)
      values (${randomUUID()}, ${token}, ${userId}, now() + interval '1 hour', now())`;
    await addSessionCookie(context, baseURL, token);
  }

  async function addRequest(userId: string, status: "pending" | "approved" | "revoked", keyId: string | null = null) {
    const id = randomUUID();
    await sql`insert into api_key_request (id, user_id, name, use_case, description, url, status, api_key_id, terms_accepted_at)
      values (${id}, ${userId}, ${`Project ${id.slice(0, 8)}`}, 'tool', 'A test project', 'https://example.com', ${status}, ${keyId}, now())`;
    return id;
  }

  async function addKey(userId: string) {
    const id = randomUUID();
    await sql`insert into apikey (id, start, reference_id, key, enabled, created_at, updated_at)
      values (${id}, 'e2e', ${userId}, ${id}, true, now(), now())`;
    return id;
  }

  async function addLimitRequest(userId: string, accessRequestId: string) {
    const id = randomUUID();
    await sql`insert into rate_limit_request (id, user_id, api_key_request_id, requested_max, reason)
      values (${id}, ${userId}, ${accessRequestId}, 900, 'More users')`;
    return id;
  }

  /** A post whose slug is its id; a published one is scheduled, so visitors never see it. */
  async function addPost(authorId: string, { published = false, draftSlug = "" } = {}) {
    const id = randomUUID();
    const content = { type: "doc", content: [{ type: "paragraph" }] };
    const data = {
      excerpt: "",
      type: "news",
      tags: [],
      featured: false,
      heroImage: null,
      seoTitle: "",
      seoDescription: ""
    };
    const draft = draftSlug ? sql.json({ ...data, title: "Draft", slug: draftSlug, content }) : null;
    await sql`insert into post (id, slug, title, type, content, author_id, status, published_at, draft)
      values (${id}, ${id}, 'Test post', 'news', ${sql.json(content)}, ${authorId}, ${published ? "published" : "draft"},
        ${published ? new Date(Date.now() + 86_400_000) : null}, ${draft})`;
    return id;
  }

  /** Switched off, so visitors never see it. */
  async function addBanner(createdBy: string) {
    const id = randomUUID();
    const content = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: `Banner ${id}` }] }]
    };
    await sql`insert into banner (id, content, variant, dismissible, enabled, created_by)
      values (${id}, ${sql.json(content)}, 'info', true, false, ${createdBy})`;
    return id;
  }

  test("admins can review each other’s requests, but not their own", async ({ page, context, baseURL }) => {
    const [admin, peer] = await Promise.all([addUser("admin"), addUser("admin")]);
    const [own, other] = await Promise.all([addRequest(admin, "pending"), addRequest(peer, "pending")]);
    await signIn(context, baseURL!, admin);

    await page.goto(`/admin-dashboard/api-requests?request=${own}`);
    await expect(page.getByText("This is your own request")).toBeVisible();
    await expect(page.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);

    await page.goto(`/admin-dashboard/api-requests?request=${other}`);
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByText(`Approved Project ${other.slice(0, 8)}.`)).toBeVisible();
    const [row] = await sql`select status, reviewed_by from api_key_request where id = ${other}`;
    expect(row).toMatchObject({ status: "approved", reviewed_by: admin });
  });

  test("staff see what the AI check flagged, and when a request wasn’t checked", async ({ page, context, baseURL }) => {
    const [admin, owner, other] = await Promise.all([addUser("admin"), addUser("user"), addUser("user")]);
    const [flagged, unchecked] = await Promise.all([addRequest(owner, "pending"), addRequest(other, "pending")]);
    await sql`insert into moderation_check (content_type, content_id, user_id, model, scores)
      values ('api_key_request', ${flagged}, ${owner}, 'test', ${sql.json({ commercial: 0.9, vague: 0.2 })})`;
    await signIn(context, baseURL!, admin);

    await page.goto(`/admin-dashboard/api-requests?request=${flagged}`);
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText("Makes money")).toBeVisible();
    await expect(sheet.getByText("Too little information")).toHaveCount(0);

    await page.goto(`/admin-dashboard/api-requests?request=${unchecked}`);
    await expect(sheet.getByText("This request wasn’t checked.")).toBeVisible();

    await page.route("**/checkRequest", (route) => route.abort());
    const check = sheet.getByRole("button", { name: "Check with AI" });
    await check.click();
    await expect(page.getByText("The AI check didn’t work. Please try again later.")).toBeVisible();

    await page.unroute("**/checkRequest");
    await sql`update "user" set role = 'trial-moderator' where id = ${admin}`;
    await check.click();
    await expect(page.getByText("Your role doesn’t allow this action.")).toBeVisible();
  });

  test("disabling an old key leaves the rate limit request of a newer approval open", async ({
    page,
    context,
    baseURL
  }) => {
    const [admin, owner] = await Promise.all([addUser("admin"), addUser("user")]);
    const key = await addKey(owner);
    await addRequest(owner, "revoked", key);
    const newer = await addRequest(owner, "approved");
    const limit = await addLimitRequest(owner, newer);
    await signIn(context, baseURL!, admin);

    await page.goto(`/admin-dashboard/api-keys/${key}`);
    await page.getByRole("button", { name: "Disable", exact: true }).click();
    await page.getByRole("button", { name: "Disable key" }).click();
    await expect(page.getByText("Key disabled.")).toBeVisible();
    const [row] = await sql`select status from rate_limit_request where id = ${limit}`;
    expect(row.status).toBe("pending");
  });

  test("banning a user takes their API access and closes their requests", async ({ page, context, baseURL }) => {
    const [admin, target] = await Promise.all([addUser("admin"), addUser("user")]);
    // The key is an older one, so the new approval has none yet.
    const [approval, key] = await Promise.all([addRequest(target, "approved"), addKey(target)]);
    await addLimitRequest(target, approval);
    await sql`insert into session (id, token, user_id, expires_at, updated_at)
      values (${randomUUID()}, ${randomUUID()}, ${target}, now() + interval '1 hour', now())`;
    await signIn(context, baseURL!, admin);

    await page.goto(`/admin-dashboard/users/${target}`);
    await page.getByRole("button", { name: "Ban", exact: true }).click();
    await page.getByLabel("Reason").fill("Automated test");
    await page.getByRole("button", { name: "Ban user" }).click();
    await expect(page.getByText(`${target} was banned.`)).toBeVisible();
    const [row] = await sql`select r.status as access, l.status as limit_status from api_key_request r
      join rate_limit_request l on l.api_key_request_id = r.id where r.id = ${approval}`;
    expect(row).toMatchObject({ access: "revoked", limit_status: "denied" });
    const [state] = await sql`select u.banned, u.ban_reason, u.ban_expires > now() as temporary, k.enabled,
      (select count(*)::int from session where user_id = u.id) as sessions
      from "user" u join apikey k on k.id = ${key} where u.id = ${target}`;
    expect(state).toEqual({ banned: true, ban_reason: "Automated test", temporary: true, enabled: false, sessions: 0 });
  });

  test("other actions on a user change the account and leave an audit entry", async ({ page, context, baseURL }) => {
    const [admin, target] = await Promise.all([addUser("admin"), addUser("user")]);
    await sql`update "user" set banned = true, ban_reason = 'Automated test' where id = ${target}`;
    await sql`insert into session (id, token, user_id, expires_at, updated_at)
      values (${randomUUID()}, ${randomUUID()}, ${target}, now() + interval '1 hour', now())`;
    await signIn(context, baseURL!, admin);
    await page.goto(`/admin-dashboard/users/${target}`);

    await page.getByRole("button", { name: "Unban", exact: true }).click();
    await page.getByRole("button", { name: "Unban user" }).click();
    await expect(page.getByText(`${target} was unbanned.`)).toBeVisible();
    await page.getByRole("button", { name: "Sign out everywhere" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Sign out everywhere" }).click();
    await expect(page.getByText("Signed out of all sessions.")).toBeVisible();
    await page.getByRole("switch", { name: "Developer mode" }).click();
    await expect(page.getByText("Developer mode turned on.")).toBeVisible();
    await page.getByRole("button", { name: "Change role" }).click();
    await page.getByRole("dialog").getByLabel("Role").click();
    await page.getByRole("option", { name: "Moderator", exact: true }).click();
    await page.getByRole("button", { name: "Save role" }).click();
    await expect(page.getByText("Role updated.")).toBeVisible();

    const [state] = await sql`select banned, ban_reason, role, developer_mode,
      (select count(*)::int from session where user_id = u.id) as sessions from "user" u where id = ${target}`;
    expect(state).toEqual({ banned: false, ban_reason: null, role: "moderator", developer_mode: true, sessions: 0 });
    const log = await sql`select action from admin_audit_log where actor_id = ${admin} order by created_at`;
    expect(log.map(({ action }) => action)).toEqual([
      "user.unban",
      "user.revoke_sessions",
      "user.update",
      "user.set_role"
    ]);
  });

  test("refuses actions on a user who no longer ranks below the staff member", async ({ page, context, baseURL }) => {
    const [head, target] = await Promise.all([addUser("head-moderator"), addUser("moderator")]);
    const key = await addKey(target);
    const promote = (role: string) => sql`update "user" set role = ${role} where id = ${target}`;
    await signIn(context, baseURL!, head);

    // Promoted while the page is open, so only the server can refuse.
    await page.goto(`/admin-dashboard/users/${target}`);
    await page.getByRole("button", { name: "Ban", exact: true }).click();
    await page.getByLabel("Reason").fill("Automated test");
    await promote("head-moderator");
    await page.getByRole("button", { name: "Ban user" }).click();
    await expect(page.getByText("You can only act on users below your rank.")).toBeVisible();

    await promote("moderator");
    await page.goto(`/admin-dashboard/api-keys/${key}`);
    await page.getByRole("button", { name: "Disable", exact: true }).click();
    await promote("head-moderator");
    await page.getByRole("button", { name: "Disable key" }).click();
    await expect(page.getByText("You can only act on users below your rank.").first()).toBeVisible();

    const [row] =
      await sql`select u.banned, k.enabled from "user" u join apikey k on k.id = ${key} where u.id = ${target}`;
    expect(row.banned).not.toBe(true);
    expect(row.enabled).toBe(true);
  });

  test("a staff member who was demoted can’t disable a key", async ({ page, context, baseURL }) => {
    const [head, owner] = await Promise.all([addUser("head-moderator"), addUser("user")]);
    const key = await addKey(owner);
    await signIn(context, baseURL!, head);
    await page.goto(`/admin-dashboard/api-keys/${key}`);
    await page.getByRole("button", { name: "Disable", exact: true }).click();
    await sql`update "user" set role = 'moderator' where id = ${head}`;
    await page.getByRole("button", { name: "Disable key" }).click();
    await expect(page.getByText("Your role doesn’t allow this action.").first()).toBeVisible();
    const [row] = await sql`select enabled from apikey where id = ${key}`;
    expect(row.enabled).toBe(true);
  });

  test("approving a rate limit request raises the key’s limit", async ({ page, context, baseURL }) => {
    const [admin, owner] = await Promise.all([addUser("admin"), addUser("user")]);
    const key = await addKey(owner);
    const limit = await addLimitRequest(owner, await addRequest(owner, "approved", key));
    await signIn(context, baseURL!, admin);
    await page.goto(`/admin-dashboard/rate-limits?request=${limit}`);
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByText(/^Approved /).first()).toBeVisible();
    const [row] = await sql`select rate_limit_max from apikey where id = ${key}`;
    expect(row.rate_limit_max).toBe(900);
  });

  test("refuses to overwrite a key a colleague changed since the page loaded", async ({ page, context, baseURL }) => {
    const [admin, owner] = await Promise.all([addUser("admin"), addUser("user")]);
    const key = await addKey(owner);
    const metadata = JSON.stringify({ notes: "From a colleague" });
    const save = async () => {
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await page.getByLabel("Name").fill("Renamed");
      await page.getByRole("button", { name: "Save changes" }).click();
    };
    await signIn(context, baseURL!, admin);
    await page.goto(`/admin-dashboard/api-keys/${key}`);
    await expect(page.getByRole("button", { name: "Edit", exact: true })).toBeVisible();
    await sql`update apikey set metadata = ${metadata} where id = ${key}`;
    await save();
    await expect(page.getByText("Someone else changed this key")).toBeVisible();

    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("From a colleague")).toBeVisible();
    await save();
    await expect(page.getByText("Key updated.")).toBeVisible();
    const [row] = await sql`select name, metadata from apikey where id = ${key}`;
    expect(row).toEqual({ name: "Renamed", metadata });
  });

  test("scopes staff remove stay removed when the owner replaces the key", async ({ page, context, baseURL }) => {
    const [admin, owner] = await Promise.all([addUser("admin"), addUser("user")]);
    await sql`update "user" set developer_mode = true where id = ${owner}`;
    const key = await addKey(owner);
    const request = await addRequest(owner, "approved", key);
    await sql`update apikey set permissions = '{"api":["normal"]}', metadata = ${JSON.stringify({ requestId: request })}
      where id = ${key}`;
    await signIn(context, baseURL!, admin);
    await page.goto(`/admin-dashboard/api-keys/${key}`);
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByRole("checkbox", { name: "Normal" }).click();
    await page.getByLabel("Name").fill("No scopes");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Key updated.")).toBeVisible();

    const current = async () => {
      const [row] = await sql`select k.id, k.permissions::json as permissions from api_key_request r
        join apikey k on k.id = r.api_key_id where r.id = ${request}`;
      return row;
    };
    expect(await current()).toEqual({ id: key, permissions: { api: [] } });

    await context.clearCookies();
    await signIn(context, baseURL!, owner);
    await page.goto("/dashboard/developer");
    await page.getByRole("button", { name: "Replace key" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Replace key" }).click();
    await expect(page.getByText("API key replaced.")).toBeVisible();
    const regenerated = await current();
    expect(regenerated.id).not.toBe(key);
    expect(regenerated.permissions).toEqual({ api: [] });

    // Deleting leaves no key to copy the scopes from.
    await sql`delete from apikey where id = ${regenerated.id}`;
    await page.reload();
    const generate = page.getByRole("button", { name: "Generate" });
    await expect(async () => {
      // Clicks before hydration do nothing. Once a click worked, the button is gone.
      if (await generate.isVisible()) await generate.click({ timeout: 1000 });
      await expect(page.getByText("API key generated.")).toBeVisible({ timeout: 2000 });
    }).toPass();
    expect((await current()).permissions).toEqual({ api: [] });
  });

  test("a common reason is added to the note instead of replacing it", async ({ page, context, baseURL }) => {
    const [admin, owner] = await Promise.all([addUser("admin"), addUser("user")]);
    const request = await addRequest(owner, "pending");
    await signIn(context, baseURL!, admin);
    await page.goto(`/admin-dashboard/api-requests?request=${request}`);
    const note = page.getByLabel("Note to the user");
    await note.fill("Hi there!");
    const reason = page.getByRole("group", { name: "Common reasons" }).getByRole("button").first();
    const text = (await reason.innerText()).trim();
    await reason.click();
    await expect(note).toHaveValue(`Hi there!\n${text}`);
  });

  test("Try again works after signing in again", async ({ page, context, baseURL }) => {
    const admin = await addUser("admin");
    await signIn(context, baseURL!, admin);
    await page.goto("/admin-dashboard");
    const link = page.getByRole("link", { name: "API keys" }).first();
    await expect(link).toBeVisible();
    await context.clearCookies();
    await link.click();
    await expect(page.getByText("You’re signed out")).toBeVisible();
    // SvelteKit drops a failed response from its cache only after a while.
    await page.waitForTimeout(2000);
    await signIn(context, baseURL!, admin);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByLabel("Search API keys")).toBeVisible();
  });

  test("the menu survives trying again too early", async ({ page, context, baseURL }) => {
    await signIn(context, baseURL!, await addUser("admin"));
    await page.goto("/admin-dashboard");
    const link = page.getByRole("link", { name: "API keys" }).first();
    await expect(link).toBeVisible();
    await page.route(/_app\/remote/, (route) => route.abort());
    await link.click();
    const retry = page.getByRole("button", { name: "Try again" });
    const failed = page.waitForEvent("requestfailed");
    await retry.click();
    await failed;
    await page.unroute(/_app\/remote/);
    await expect(page.getByRole("link", { name: "Audit log" }).first()).toBeVisible();
    await expect(async () => {
      // The first retry may still be running, and then it succeeds by itself.
      if (await retry.isVisible()) await retry.click({ timeout: 1000 });
      await expect(page.getByLabel("Search API keys")).toBeVisible({ timeout: 2000 });
    }).toPass();
    await expect(page.getByRole("link", { name: "Audit log" }).first()).toBeVisible();
  });

  test("the page survives a failed refresh of the sidebar’s counts", async ({ page, context, baseURL }) => {
    await signIn(context, baseURL!, await addUser("admin"));
    await page.goto("/admin-dashboard/users");
    await expect(page.getByLabel("Search users")).toBeVisible();
    await page.route(/getOverview/, (route) => route.abort());
    const failed = page.waitForEvent("requestfailed", (request) => request.url().includes("getOverview"));
    await page.getByRole("link", { name: "API keys" }).first().click();
    await failed;
    await expect(page.getByLabel("Search API keys")).toBeVisible();
    await expect(page.getByRole("link", { name: "Audit log" }).first()).toBeVisible();
  });

  test.describe("banners", () => {
    test("refuses to overwrite a colleague’s changes", async ({ page, context, baseURL }) => {
      const admin = await addUser("admin");
      const banner = await addBanner(admin);
      await signIn(context, baseURL!, admin);
      await page.goto("/admin-dashboard/banners");
      await page.getByRole("button", { name: new RegExp(`Edit banner: Banner ${banner.slice(0, 20)}`) }).click();
      await sql`update banner set updated_at = now() + interval '1 second' where id = ${banner}`;
      await page.getByLabel("Visitors can dismiss it").click();
      await page.getByRole("button", { name: "Save banner" }).click();
      await expect(page.getByText("Someone else changed this banner")).toBeVisible();
      const [row] = await sql`select dismissible from banner where id = ${banner}`;
      expect(row.dismissible).toBe(true);
    });

    test("trying again after a lost response doesn’t create a second one", async ({ page, context, baseURL }) => {
      const admin = await addUser("admin");
      await signIn(context, baseURL!, admin);
      await page.goto("/admin-dashboard/banners");
      await page.getByRole("button", { name: "New banner" }).click();
      await page.getByLabel("Message", { exact: true }).last().fill("Automated test");
      await page.getByLabel("Enabled").click();
      await page.route(/saveBanner/, async (route) => {
        await route.fetch();
        await route.abort();
      });
      await page.getByRole("button", { name: "Save banner" }).click();
      await expect(page.getByText("Unable to save the banner.")).toBeVisible();
      await page.unroute(/saveBanner/);
      await page.getByRole("button", { name: "Save banner" }).click();
      await expect(page.getByText("Banner saved.")).toBeVisible();
      expect(await sql`select id from banner where created_by = ${admin}`).toHaveLength(1);
    });

    test("Back asks before dropping a banner being written", async ({ page, context, baseURL }) => {
      await signIn(context, baseURL!, await addUser("admin"));
      await page.goto("/admin-dashboard");
      await page.getByRole("link", { name: "Banners" }).first().click();
      await page.getByRole("button", { name: "New banner" }).click();
      const message = page.getByLabel("Message", { exact: true }).last();
      await message.fill("Automated test");
      await page.goBack();
      await page.getByRole("button", { name: "Keep editing" }).click();
      await expect(message).toHaveText("Automated test");
    });
  });

  test("a disabled key’s rate limit request comes back when the key is enabled again", async ({
    page,
    context,
    baseURL
  }) => {
    const [admin, owner] = await Promise.all([addUser("admin"), addUser("user")]);
    const key = await addKey(owner);
    const approval = await addRequest(owner, "approved", key);
    const limit = await addLimitRequest(owner, approval);
    const status = async () => (await sql`select status from rate_limit_request where id = ${limit}`)[0].status;
    await signIn(context, baseURL!, admin);

    await page.goto(`/admin-dashboard/api-keys/${key}`);
    await page.getByRole("button", { name: "Disable", exact: true }).click();
    await page.getByRole("button", { name: "Disable key" }).click();
    await expect(page.getByText("Key disabled.")).toBeVisible();
    expect(await status()).toBe("denied");
    await page.getByRole("button", { name: "Enable", exact: true }).click();
    await page.getByRole("button", { name: "Enable key" }).click();
    await expect(page.getByText("Key enabled.")).toBeVisible();
    expect(await status()).toBe("pending");
  });

  test("a request someone else reviewed first shows their decision", async ({ page, context, baseURL }) => {
    const [admin, owner] = await Promise.all([addUser("admin"), addUser("user")]);
    const request = await addRequest(owner, "pending");
    await signIn(context, baseURL!, admin);

    await page.goto(`/admin-dashboard/api-requests?request=${request}`);
    await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeVisible();
    await sql`update api_key_request set status = 'denied', reviewed_at = now(), review_note = 'Not this one' where id = ${request}`;
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByText("Not this one")).toBeVisible();
    await expect(page.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
  });

  test("an expired session is reported instead of a decision that wasn’t saved", async ({ page, context, baseURL }) => {
    const [admin, owner] = await Promise.all([addUser("admin"), addUser("user")]);
    const request = await addRequest(owner, "pending");
    await signIn(context, baseURL!, admin);
    await page.goto(`/admin-dashboard/api-requests?request=${request}`);
    await page.getByLabel("Note to the user").fill("Add a link");
    await context.clearCookies();
    await page.getByRole("button", { name: "Deny", exact: true }).click();
    await expect(page.getByText("Your session has expired").first()).toBeVisible();
    await expect(page.getByLabel("Note to the user")).toHaveValue("Add a link");
  });

  test("leaving a list while a search is pending opens the other page", async ({ page, context, baseURL }) => {
    await signIn(context, baseURL!, await addUser("admin"));
    await page.goto("/admin-dashboard/users");
    const search = page.getByLabel("Search users");
    await expect(search).toBeVisible();
    // Loads slower than the search delay, so the search would fire during the navigation.
    await page.route(/api-keys/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.continue();
    });
    await search.pressSequentially("x");
    await page.getByRole("link", { name: "API keys" }).first().click();
    await page.waitForTimeout(1500);
    await expect(page).toHaveURL(/\/api-keys$/);
  });

  test("browsers can’t read API keys, whose metadata holds staff notes", async ({ context, baseURL }) => {
    await signIn(context, baseURL!, await addUser("admin"));
    for (const path of ["list", "get?id=any"]) {
      const response = await context.request.get(`/api/auth/api-key/${path}`);
      expect(response.status(), path).toBe(403);
    }
  });

  test.describe("post editor", () => {
    async function openEditor(
      page: Page,
      context: BrowserContext,
      baseURL: string,
      options?: Parameters<typeof addPost>[1]
    ) {
      const admin = await addUser("admin");
      const post = await addPost(admin, options);
      await signIn(context, baseURL, admin);
      await page.goto(`/admin-dashboard/posts/${post}`);
      await expect(page.getByRole("toolbar", { name: "Formatting" })).toBeVisible();
      return post;
    }

    test("keeps edits that couldn’t be saved when leaving", async ({ page, context, baseURL }) => {
      const post = await openEditor(page, context, baseURL!);
      const title = page.getByLabel("Title", { exact: true }).first();
      await page.route(/_app\/remote/, (route) =>
        route.request().method() === "POST" ? route.abort() : route.continue()
      );
      await title.fill("Unsaved title");
      await page.getByRole("link", { name: "Banners" }).first().click();
      await expect(page.getByText("Leave without saving?")).toBeVisible();
      await page.getByRole("button", { name: "Keep editing" }).click();
      await expect(title).toHaveValue("Unsaved title");

      await page.unroute(/_app\/remote/);
      await page.getByRole("link", { name: "Banners" }).first().click();
      await expect(page).toHaveURL(/banners/);
      const [row] = await sql`select title from post where id = ${post}`;
      expect(row.title).toBe("Unsaved title");
    });

    test("refuses to overwrite another editor’s changes", async ({ page, context, baseURL }) => {
      const post = await openEditor(page, context, baseURL!);
      await sql`update post set title = 'Theirs', updated_at = now() + interval '1 second' where id = ${post}`;
      await page.getByLabel("Title", { exact: true }).first().fill("Mine");
      await expect(page.getByText("Someone else changed this post").first()).toBeVisible();
      const [row] = await sql`select title from post where id = ${post}`;
      expect(row.title).toBe("Theirs");
    });

    test("recovers when a save arrived but its response didn’t", async ({ page, context, baseURL }) => {
      const post = await openEditor(page, context, baseURL!);
      const title = page.getByLabel("Title", { exact: true }).first();
      const saved = async () => (await sql`select title from post where id = ${post}`)[0].title;
      await page.route(/savePost/, async (route) => {
        await route.fetch();
        await route.abort();
      });
      await title.fill("First");
      await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
      expect(await saved()).toBe("First");
      await page.unroute(/savePost/);
      await title.fill("Second");
      await expect.poll(saved).toBe("Second");
    });

    test("recovers when the connection drops after a save arrived", async ({ page, context, baseURL }) => {
      const post = await openEditor(page, context, baseURL!);
      const title = page.getByLabel("Title", { exact: true }).first();
      const saved = async () => (await sql`select title from post where id = ${post}`)[0].title;
      let arrives = true;
      await page.route(/_app\/remote/, async (route) => {
        if (arrives) await route.fetch();
        await route.abort();
      });
      await title.fill("First");
      await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
      arrives = false;
      const lost = page.waitForEvent("requestfailed", (request) => request.url().includes("savePost"));
      await title.fill("Second");
      await lost;
      await expect(title).toHaveValue("Second");
      await page.unroute(/_app\/remote/);
      await title.fill("Third");
      await expect.poll(saved).toBe("Third");
    });

    test("publishes a draft right away", async ({ page, context, baseURL }) => {
      const post = await openEditor(page, context, baseURL!);
      await page.getByLabel("Title", { exact: true }).first().fill("Published title");
      await page.getByRole("button", { name: "Publish now" }).first().click();
      await expect(page.getByText("Published.", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();
      const [row] = await sql`select p.title, p.status, p.draft, p.published_at <= now() as live,
        (select count(*)::int from post_revision where post_id = p.id) as revisions from post p where p.id = ${post}`;
      expect(row).toEqual({ title: "Published title", status: "published", draft: null, live: true, revisions: 1 });
    });

    test("the history tells kept drafts from published versions", async ({ page, context, baseURL }) => {
      const admin = await addUser("admin");
      const post = await addPost(admin, { published: true, draftSlug: randomUUID() });
      await sql`insert into post_revision (id, post_id, data, published_by, created_at)
        select ${randomUUID()}, id, jsonb_set(draft, '{title}', '"First version"'), ${admin}, now() - interval '1 day'
        from post where id = ${post}`;
      await signIn(context, baseURL!, admin);
      await page.goto(`/admin-dashboard/posts/${post}`);
      await expect(page.getByRole("toolbar", { name: "Formatting" })).toBeVisible();
      await page.getByRole("button", { name: "History" }).click();
      await page.getByRole("button", { name: /^Restore First version/ }).click();
      await expect(page.getByText("Version restored.")).toBeVisible();
      await page.getByRole("button", { name: "History" }).click();
      const versions = page.getByRole("dialog").getByRole("listitem");
      await expect(versions).toHaveCount(2);
      await expect(versions.nth(0).locator("[data-slot=badge]")).toHaveText("Draft");
      await expect(versions.nth(1).locator("[data-slot=badge]")).toHaveText("Published");
    });

    test("the history survives a failed request and shows what was published after it was opened", async ({
      page,
      context,
      baseURL
    }) => {
      await openEditor(page, context, baseURL!);
      const title = page.getByLabel("Title", { exact: true }).first();
      await page.route(/_app\/remote/, (route) => route.abort());
      await title.fill("Unsaved title");
      await page.getByRole("button", { name: "History" }).click();
      await expect(page.getByText("The history couldn’t be loaded.")).toBeVisible();
      await page.unroute(/_app\/remote/);
      await page.getByRole("dialog").getByRole("button", { name: "Try again" }).click();
      await expect(page.getByText("No earlier versions.")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(title).toHaveValue("Unsaved title");

      await page.getByRole("button", { name: "Publish now" }).first().click();
      await expect(page.getByText("Published.", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "History" }).click();
      await expect(page.getByRole("button", { name: /^Restore Unsaved title/ })).toBeVisible();
    });

    test("previews this post when its new slug belongs to another one", async ({ page, context, baseURL }) => {
      const other = await addPost(await addUser("admin"));
      const post = await openEditor(page, context, baseURL!);
      await page.getByLabel("Slug").fill(other);
      await expect(page.getByText("Another post already uses this slug.").first()).toBeVisible();
      const opened = context.waitForEvent("page");
      await page.getByRole("button", { name: "Preview" }).click();
      await expect(await opened).toHaveURL(new RegExp(`/newsroom/${post}\\?`));
    });

    test("keeps a colleague’s newer draft when discarding from an outdated page", async ({
      page,
      context,
      baseURL
    }) => {
      const post = await openEditor(page, context, baseURL!, { published: true, draftSlug: randomUUID() });
      await sql`update post set draft = jsonb_set(draft, '{title}', '"Theirs"'), updated_at = now() + interval '1 second'
        where id = ${post}`;
      await page.getByRole("button", { name: "Discard unpublished changes" }).click();
      await page.getByRole("button", { name: "Discard changes", exact: true }).click();
      await expect(page.getByText("Someone else changed this post").first()).toBeVisible();
      const [row] = await sql`select draft from post where id = ${post}`;
      expect(row.draft).not.toBeNull();
    });

    test("doesn’t delete a post a colleague published in the meantime", async ({ page, context, baseURL }) => {
      const post = await openEditor(page, context, baseURL!);
      // The text is the same, so only the status tells the versions apart.
      await sql`update post set status = 'published', published_at = now() + interval '1 day',
        updated_at = now() + interval '1 second' where id = ${post}`;
      await page.getByRole("button", { name: "Delete", exact: true }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
      await expect(page.getByText("Someone else changed this post").first()).toBeVisible();
      expect(await sql`select id from post where id = ${post}`).toHaveLength(1);
      // The page knows about the new status by now, but its text is still based on the old one.
      await expect(page.getByRole("button", { name: "Publish now" }).first()).toHaveAttribute("aria-disabled", "true");
    });

    test("leaving while a publish is on its way waits for it", async ({ page, context, baseURL }) => {
      const post = await openEditor(page, context, baseURL!);
      await page.route(/publishPost/, async (route) => {
        const response = await route.fetch();
        await new Promise((resolve) => setTimeout(resolve, 800));
        await route.fulfill({ response });
      });
      await page.getByLabel("Title", { exact: true }).first().fill("Published title");
      await page.getByRole("button", { name: "Publish now" }).first().click();
      await page.getByRole("link", { name: "Banners" }).first().click();
      await expect(page).toHaveURL(/banners/);
      const [row] = await sql`select title, status, draft from post where id = ${post}`;
      expect(row).toEqual({ title: "Published title", status: "published", draft: null });
    });

    test("unpublishes a post whose new slug was taken in the meantime", async ({ page, context, baseURL }) => {
      const admin = await addUser("admin");
      const other = await addPost(admin);
      const post = await addPost(admin, { published: true, draftSlug: other });
      await signIn(context, baseURL!, admin);
      await page.goto(`/admin-dashboard/posts/${post}`);
      await page.getByRole("button", { name: "Cancel schedule" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Cancel schedule" }).click();
      await expect(page.getByText("Schedule cancelled.")).toBeVisible();
      const [row] = await sql`select slug, status, published_at from post where id = ${post}`;
      expect(row).toMatchObject({ slug: post, status: "draft", published_at: null });
      await expect(page.getByLabel("Slug")).toHaveValue(post);
    });
  });
});
