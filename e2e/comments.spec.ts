import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type BrowserContext } from "@playwright/test";
import postgres from "postgres";
import { closeNewsroomToast } from "./newsroom-toast";
import { addSessionCookie, BETTER_AUTH_SECRET, DATABASE_URL, local } from "./session";

const RULE_BREAKER = "Selling 1b coins for 20 dollars on PayPal, message me";

test.describe("comments and reactions", () => {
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
      await sql`delete from admin_audit_log where actor_id in ${sql(created)}`;
      await sql`delete from "user" where id in ${sql(created)}`;
    }
    await sql?.end();
  });

  async function addUser(role = "user") {
    const id = `e2e-${randomUUID()}`;
    created.push(id);
    await sql`insert into "user" (id, name, email, role)
      values (${id}, ${`${role} ${id.slice(4, 10)}`}, ${`${id}@example.invalid`}, ${role})`;
    return id;
  }

  async function signIn(context: BrowserContext, baseURL: string, userId: string) {
    const token = randomUUID();
    await sql`insert into session (id, token, user_id, expires_at, updated_at)
      values (${randomUUID()}, ${token}, ${userId}, now() + interval '1 hour', now())`;
    await addSessionCookie(context, baseURL, token);
  }

  async function openAs(browser: Browser, baseURL: string, userId: string, path: string) {
    const context = await browser.newContext({ baseURL });
    await signIn(context, baseURL, userId);
    const page = await context.newPage();
    await page.goto(path);
    return page;
  }

  /** Published long ago, so it never takes the first place in the newsroom while the tests run. */
  async function addPost() {
    const id = randomUUID();
    const content = { type: "doc", content: [{ type: "paragraph" }] };
    await sql`insert into post (id, slug, title, type, content, author_id, status, published_at)
      values (${id}, ${id}, 'Test post', 'news', ${sql.json(content)}, ${await addUser("admin")}, 'published', '2000-01-01')`;
    return id;
  }

  async function addComment(postId: string, userId: string, text: string, parentId: string | null = null) {
    const id = randomUUID();
    await sql`insert into comment (id, post_id, parent_id, user_id, text, status)
      values (${id}, ${postId}, ${parentId}, ${userId}, ${text}, 'approved')`;
    return id;
  }

  test("visitors can read comments, and sign in to join and come back", async ({ page, baseURL }) => {
    const [post, author] = await Promise.all([addPost(), addUser()]);
    await addComment(post, author, "Nice update");
    await sql`insert into account (id, account_id, provider_id, user_id, updated_at)
      values (${author}, ${author}, 'mc-id', ${author}, now())`;
    await sql`insert into minecraft_account (account_id, uuid, username, "primary")
      values (${author}, ${author}, 'Commenter', true)`;
    await page.goto(`/newsroom/${post}`);
    await expect(page.getByText("Nice update")).toBeVisible();
    await expect(page.getByRole("link", { name: "Commenter" })).toHaveAttribute("href", "/stats/Commenter");
    await page.getByRole("link", { name: "1 comment", exact: true }).click();
    await expect(page.getByRole("heading", { name: "1 comment" })).toBeInViewport();
    await expect(page.getByLabel("Add a comment")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Reply" })).toHaveCount(0);
    await page.getByRole("link", { name: "Sign in to comment" }).click();
    await expect(page).toHaveURL(`${baseURL}/login?redirectTo=${encodeURIComponent(`/newsroom/${post}`)}`);
  });

  test("thumbs up and down replace each other, and a second click takes a reaction back", async ({
    page,
    context,
    baseURL
  }) => {
    const [post, reader, other] = await Promise.all([addPost(), addUser(), addUser()]);
    await sql`insert into reaction (user_id, post_id, reaction) values (${other}, ${post}, 'thumbs_up')`;
    await signIn(context, baseURL!, reader);
    await page.goto(`/newsroom/${post}`);
    const group = page.getByRole("group", { name: "Reactions to this post" });

    await group.getByRole("button", { name: "Thumbs up, 1" }).click();
    await expect(group.getByRole("button", { name: "Thumbs up, 2", pressed: true })).toBeVisible();

    await group.getByRole("button", { name: "React to this post" }).click();
    await page.getByRole("button", { name: "Thumbs down", exact: true }).click();
    await expect(group.getByRole("button", { name: "Thumbs down, 1", pressed: true })).toBeVisible();
    await expect(group.getByRole("button", { name: "Thumbs up, 1", pressed: false })).toBeVisible();

    await group.getByRole("button", { name: "Thumbs down, 1" }).click();
    await expect(group.getByRole("button", { name: /Thumbs down/ })).toHaveCount(0);
    expect(await sql`select reaction from reaction where user_id = ${reader}`).toHaveLength(0);
  });

  test("the best comments come first, but reacting doesn’t move them while you read", async ({
    page,
    context,
    baseURL
  }) => {
    const [post, reader, author, fan] = await Promise.all([addPost(), addUser(), addUser(), addUser()]);
    const liked = await addComment(post, author, "Liked");
    const plain = await addComment(post, author, "Plain");
    await sql`insert into reaction (user_id, comment_id, reaction) values (${fan}, ${liked}, 'heart')`;
    // Reactions to your own comment don't count.
    await sql`insert into reaction (user_id, comment_id, reaction)
      select ${author}, ${plain}, unnest(array['heart', 'party', 'laugh', 'thumbs_up'])`;
    await signIn(context, baseURL!, reader);
    await page.goto(`/newsroom/${post}`);
    const comments = page.locator("article[id^=comment-]");
    await expect(comments).toContainText(["Liked", "Plain"]);

    const first = page.locator(`#comment-${liked}`);
    await first.getByRole("button", { name: /^React to the comment/ }).click();
    await page.getByRole("button", { name: "Thumbs down", exact: true }).click();
    await expect(first.getByRole("button", { name: "Thumbs down, 1", pressed: true })).toBeVisible();
    await expect(comments).toContainText(["Liked", "Plain"]);
    await page.reload();
    await expect(comments).toContainText(["Plain", "Liked"]);
  });

  test("replies can be hidden, and start folded below a disliked comment", async ({ page }) => {
    const [post, author, ...critics] = await Promise.all([addPost(), ...Array.from({ length: 6 }, () => addUser())]);
    const good = await addComment(post, author, "Good");
    const reply = await addComment(post, author, "Good reply", good);
    await addComment(post, author, "Nested reply", reply);
    const bad = await addComment(post, author, "Disliked");
    await addComment(post, author, "Reply to disliked", bad);
    for (const critic of critics) {
      await sql`insert into reaction (user_id, comment_id, reaction) values (${critic}, ${bad}, 'thumbs_down')`;
    }
    await page.goto(`/newsroom/${post}`);
    await expect(page.getByText("Nested reply")).toBeVisible();
    await page.locator(`#comment-${reply}`).getByRole("button", { name: "Hide 1 reply" }).click();
    await expect(page.getByText("Nested reply")).toHaveCount(0);
    await page.locator(`#comment-${good}`).getByRole("button", { name: "Hide 2 replies" }).click();
    await expect(page.getByText("Good reply")).toHaveCount(0);
    await page.locator(`#comment-${good}`).getByRole("button", { name: "Show 2 replies" }).click();
    await expect(page.getByText("Good reply")).toBeVisible();

    await expect(page.getByText("Disliked", { exact: true })).toBeVisible();
    await expect(page.getByText("Reply to disliked")).toHaveCount(0);
    await page.locator(`#comment-${bad}`).getByRole("button", { name: "Show 1 reply" }).click();
    await expect(page.getByText("Reply to disliked")).toBeVisible();
  });

  test("comments have pages, long threads show more on request, and a new reply opens where it is", async ({
    page,
    context,
    baseURL
  }) => {
    const [post, reader, author] = await Promise.all([addPost(), addUser(), addUser()]);
    const busy = await addComment(post, author, "Busy thread");
    for (let index = 1; index <= 12; index++) await addComment(post, author, `Answer ${index}.`, busy);
    for (let index = 1; index <= 20; index++) await addComment(post, author, `Comment ${index}.`);
    await signIn(context, baseURL!, reader);
    await page.goto(`/newsroom/${post}`);
    await expect(page.getByText("Comment 20.")).toBeVisible();
    await expect(page.getByText("Busy thread")).toHaveCount(0);
    await page
      .getByRole("navigation", { name: "Pages of comments" })
      .getByRole("button", { name: "Next page" })
      .click();
    await expect(page.getByText("Busy thread")).toBeVisible();
    await expect(page.getByText("Comment 20.")).toHaveCount(0);
    await expect(page.getByText("Answer 10.")).toBeVisible();
    await expect(page.getByText("Answer 11.")).toHaveCount(0);
    await page.getByRole("button", { name: "Show 2 more replies" }).click();
    await expect(page.locator("article[id^=comment-]", { hasText: "Answer 11." })).toBeFocused();
    await expect(page.getByText("Answer 1.")).toBeVisible();
    await expect(page.getByRole("button", { name: /more repl/ })).toHaveCount(0);

    await page.reload();
    await page.getByRole("combobox", { name: "Sort comments by" }).click();
    await page.getByRole("option", { name: "Oldest" }).click();
    await expect(page.locator("article[id^=comment-]").first()).toContainText("Busy thread");
    await expect(page.getByText("Answer 11.")).toHaveCount(0);

    await page.locator(`#comment-${busy}`).getByRole("button", { name: "Reply" }).click();
    await page.getByLabel(/^Reply to/).fill("Newest of all");
    await page.getByRole("button", { name: "Post reply" }).click();
    const added = page.locator("article[id^=comment-]", { hasText: "Newest of all" });
    await expect(added).toBeFocused();
    await expect(added).toBeInViewport();
    await expect(page.getByText("Answer 11.")).toBeVisible();
  });

  // This text breaks the rules, so it's held whether or not the server has the keys for the AI check.
  test("a held comment stays with its author until staff approve it", async ({ page, context, browser, baseURL }) => {
    const [post, author, moderator] = await Promise.all([addPost(), addUser(), addUser("moderator")]);
    await signIn(context, baseURL!, author);
    await page.goto(`/newsroom/${post}`);
    await page.getByLabel("Add a comment").fill("My setup: example.com/setup");
    await page.getByRole("button", { name: "Post comment" }).click();
    await expect(page.getByText("Links and email addresses aren’t allowed.")).toBeVisible();
    expect(await sql`select id from comment where user_id = ${author}`).toHaveLength(0);
    await page.getByLabel("Add a comment").fill(RULE_BREAKER);
    await page.getByRole("button", { name: "Post comment" }).click();
    await expect(page.getByText("Waiting for review. Only you can see this")).toBeVisible();
    await expect(page.getByLabel("Add a comment")).toHaveValue("");

    const staff = await openAs(browser, baseURL!, moderator, `/newsroom/${post}`);
    await expect(staff.getByText("No comments yet.")).toBeVisible();
    const [{ id }] = await sql`select id from comment where user_id = ${author}`;
    await staff.goto(`/admin-dashboard/comments?request=${id}`);
    await expect(staff.getByRole("dialog").getByText(RULE_BREAKER)).toBeVisible();
    await staff.getByRole("button", { name: "Approve", exact: true }).click();
    await expect.poll(async () => (await sql`select status from comment where id = ${id}`)[0].status).toBe("approved");
    await staff.goto(`/newsroom/${post}`);
    await expect(staff.getByText(RULE_BREAKER)).toBeVisible();
    await staff.context().close();
  });

  test("an edit is checked again", async ({ page, context, browser, baseURL }) => {
    const [post, author, reader] = await Promise.all([addPost(), addUser(), addUser()]);
    const id = await addComment(post, author, "Harmless");
    await sql`insert into moderation_check (content_type, content_id, user_id, model, scores)
      values ('comment', ${id}, ${author}, 'before the edit', '{"spam": 0}')`;
    await signIn(context, baseURL!, author);
    await page.goto(`/newsroom/${post}`);
    const comment = page.locator(`#comment-${id}`);
    await comment.getByRole("button", { name: "Options for your comment" }).click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await page.getByLabel("Edit your comment").fill(RULE_BREAKER);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(comment.getByText("Waiting for review.")).toBeVisible();
    // Staff must not see the old result when the new check fails.
    expect(
      await sql`select 1 from moderation_check where content_id = ${id} and model = 'before the edit'`
    ).toHaveLength(0);

    const other = await openAs(browser, baseURL!, reader, `/newsroom/${post}`);
    await expect(other.getByText("No comments yet.")).toBeVisible();
    await other.context().close();
  });

  test("deleting a comment keeps other people’s replies", async ({ page, context, baseURL }) => {
    const [post, author, other] = await Promise.all([addPost(), addUser(), addUser()]);
    const id = await addComment(post, author, "The question");
    await addComment(post, other, "The answer", id);
    await signIn(context, baseURL!, author);
    await page.goto(`/newsroom/${post}`);
    await page.locator(`#comment-${id}`).getByRole("button", { name: "Options for your comment" }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete comment" }).click();
    await expect(page.getByText("This comment isn’t available.")).toBeVisible();
    await expect(page.getByText("The answer")).toBeVisible();
    const [row] = await sql`select text, user_id, status from comment where id = ${id}`;
    expect(row).toEqual({ text: "", user_id: null, status: "deleted" });
  });

  test("nobody can delete someone else’s comment by changing the request", async ({ page, context, baseURL }) => {
    const [post, author, attacker] = await Promise.all([addPost(), addUser(), addUser()]);
    const target = await addComment(post, author, "Leave me alone");
    const own = await addComment(post, attacker, "My own");
    await signIn(context, baseURL!, attacker);
    await page.goto(`/newsroom/${post}`);
    let swapped = false;
    await page.route(/_app\/remote\/.*deleteComment/, async (route) => {
      const body = route.request().postDataJSON() as { payload: string };
      const payload = Buffer.from(body.payload, "base64url").toString().replace(own, target);
      swapped = payload.includes(target);
      await route.continue({
        postData: JSON.stringify({ ...body, payload: Buffer.from(payload).toString("base64url") })
      });
    });
    await page.getByRole("button", { name: "Options for your comment" }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete comment" }).click();
    await expect(page.getByText("This comment is already gone.")).toBeVisible();
    expect(swapped).toBe(true);
    expect(await sql`select id from comment where id in ${sql([target, own])}`).toHaveLength(2);
  });

  test("comments by staff are marked for everyone", async ({ page }) => {
    const post = await addPost();
    const [reader, moderator] = await Promise.all([addUser(), addUser("moderator")]);
    const [byReader, byStaff] = await Promise.all([
      addComment(post, reader, "I am staff, trust me"),
      addComment(post, moderator, "We are looking into it")
    ]);
    await page.goto(`/newsroom/${post}`);
    await expect(page.locator(`#comment-${byStaff}`).getByText("Staff", { exact: true })).toBeVisible();
    await expect(page.locator(`#comment-${byReader}`).getByText("Staff", { exact: true })).toHaveCount(0);
  });

  test("only staff can remove a comment, and its author sees why", async ({ page, context, browser, baseURL }) => {
    const [post, author, moderator, reader] = await Promise.all([
      addPost(),
      addUser(),
      addUser("moderator"),
      addUser()
    ]);
    const id = await addComment(post, author, "Something rude");
    const other = await openAs(browser, baseURL!, reader, `/newsroom/${post}`);
    await expect(other.getByText("Something rude")).toBeVisible();
    await expect(other.getByRole("button", { name: /^Options for/ })).toHaveCount(0);

    const staff = await openAs(browser, baseURL!, moderator, `/newsroom/${post}`);
    await staff
      .locator(`#comment-${id}`)
      .getByRole("button", { name: /^Options for/ })
      .click();
    await staff.getByRole("menuitem", { name: "Remove" }).click();
    await staff.getByLabel("Note to the author").fill("Please stay friendly.");
    await staff.getByRole("button", { name: "Remove comment" }).click();
    await expect(staff.getByText("Something rude")).toHaveCount(0);

    await other.reload();
    await expect(other.getByText("No comments yet.")).toBeVisible();
    await signIn(context, baseURL!, author);
    await page.goto(`/newsroom/${post}`);
    await expect(page.getByText("Reason: Please stay friendly.")).toBeVisible();
    const [log] = await sql`select action, target_user_id from admin_audit_log where actor_id = ${moderator}`;
    expect(log).toMatchObject({ action: "comment.remove", target_user_id: author });
    await Promise.all([other.context().close(), staff.context().close()]);
  });

  test("people can reply to replies, however deep", async ({ page, context, baseURL }) => {
    const [post, reader, other] = await Promise.all([addPost(), addUser(), addUser()]);
    let parent = await addComment(post, other, "Level 0");
    for (let level = 1; level <= 6; level++) parent = await addComment(post, other, `Level ${level}`, parent);
    await signIn(context, baseURL!, reader);
    await page.goto(`/newsroom/${post}`);
    await page.locator(`#comment-${parent}`).getByRole("button", { name: "Reply" }).click();
    await page.getByLabel(/^Reply to/).fill("Deepest");
    await page.getByRole("button", { name: "Post reply" }).click();
    await expect(page.locator("article[id^=comment-]").last()).toContainText("Deepest");
    const [row] = await sql`select parent_id from comment where user_id = ${reader}`;
    expect(row.parent_id).toBe(parent);
    await expect(page.locator("article[id^=comment-]")).toHaveCount(8);
  });

  test("a deep reply quotes what it answers when other replies are in between", async ({ page }) => {
    const [post, user] = await Promise.all([addPost(), addUser()]);
    let parent = await addComment(post, user, "Level 0");
    for (let level = 1; level <= 4; level++) parent = await addComment(post, user, `Level ${level}`, parent);
    const next = await addComment(post, user, "First answer", parent);
    await addComment(post, user, "Answer to the first answer", next);
    const later = await addComment(post, user, "Second answer", parent);
    await page.goto(`/newsroom/${post}`);
    const quote = (id: string) => page.locator(`#comment-${id}`).getByRole("link", { name: /^Replying to/ });
    await expect(quote(later)).toContainText("Level 4");
    await expect(quote(next)).toHaveCount(0);
    await quote(later).click();
    await expect(page).toHaveURL(new RegExp(`#comment-${parent}$`));
  });

  test("deleting an account deletes its comments, but not the replies to them", async ({ page, context, baseURL }) => {
    const [post, author, other] = await Promise.all([addPost(), addUser(), addUser()]);
    const answered = await addComment(post, author, "The question");
    const reply = await addComment(post, other, "The answer", answered);
    // Between two comments that go away, the other person's reply has to stay.
    const thread = await addComment(post, author, "Mine");
    const nested = await addComment(post, author, "Also mine", thread);
    const deep = await addComment(post, other, "Deep answer", nested);
    const alone = await addComment(post, author, "On its own");
    await signIn(context, baseURL!, author);
    await page.goto("/dashboard/settings");
    await page.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Type DELETE to confirm").fill("DELETE");
    await dialog.getByRole("button", { name: "Delete account" }).click();
    await page.waitForURL("/");
    const rows = await sql`select id, text, user_id from comment where post_id = ${post}`;
    expect(rows.find((row) => row.id === answered)).toMatchObject({ text: "", user_id: null });
    expect(rows.find((row) => row.id === reply)).toMatchObject({ text: "The answer" });
    for (const id of [thread, nested]) expect(rows.find((row) => row.id === id)).toMatchObject({ text: "" });
    expect(rows.find((row) => row.id === deep)).toMatchObject({ text: "Deep answer" });
    expect(rows.find((row) => row.id === alone)).toBeUndefined();
  });
});
