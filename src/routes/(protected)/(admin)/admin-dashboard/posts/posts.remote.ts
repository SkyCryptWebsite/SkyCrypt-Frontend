import { command, query, requested } from "$app/server";
import { error } from "@sveltejs/kit";
import { and, count, desc, eq, gt, ilike, inArray, lte, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { audit, contains, requireStaff } from "#lib/server/admin";
import { db } from "#lib/server/db";
import { comment, moderationCheck, post, postRevision } from "#lib/server/db/schema";
import { invalidate } from "#lib/server/newsroom-cache";
import { getPublicProfiles } from "#lib/server/public-profile";
import { assertValidContent } from "#lib/server/rich-text";
import { presignUpload } from "#lib/server/storage";
import { listArgs } from "#lib/shared/admin";
import {
  livePublishDate,
  offlinePublishDate,
  POST_FILTERS,
  postData,
  UPLOAD_LIMITS,
  UPLOAD_TYPES,
  type PostData
} from "#lib/shared/newsroom";

const requireEditor = () => requireStaff({ content: ["manage"] });

/** Browsers keep the lists someone looked at for a while; entries over this limit show an error instead. */
const MAX_LISTS = 20;

const workingTitle = sql<string>`coalesce(${post.draft}->>'title', ${post.title})`;

export const listPosts = query(
  listArgs.extend({ status: z.enum(POST_FILTERS).default("all") }),
  async ({ page, size, q, status }) => {
    await requireEditor();
    const now = new Date();
    const where = and(
      status === "draft" ? eq(post.status, "draft") : undefined,
      status === "scheduled" ? and(eq(post.status, "published"), gt(post.publishedAt, now)) : undefined,
      status === "published" ? and(eq(post.status, "published"), lte(post.publishedAt, now)) : undefined,
      q ? or(ilike(workingTitle, contains(q)), ilike(post.slug, contains(q))) : undefined
    );
    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          id: post.id,
          title: workingTitle,
          slug: post.slug,
          type: post.type,
          status: post.status,
          featured: post.featured,
          publishedAt: post.publishedAt,
          updatedAt: post.updatedAt,
          hasChanges: sql<boolean>`${post.draft} is not null`,
          authorId: post.authorId
        })
        .from(post)
        .where(where)
        .orderBy(desc(post.updatedAt))
        .limit(size)
        .offset((page - 1) * size),
      db.select({ total: count() }).from(post).where(where)
    ]);
    const profiles = await getPublicProfiles(rows.map((row) => row.authorId));
    return {
      total,
      rows: rows.map((row) => ({ ...row, author: (row.authorId && profiles.get(row.authorId)) || null }))
    };
  }
);

export const createPost = command(async () => {
  const { staff } = await requireEditor();
  const id = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(post).values({
      id,
      slug: `untitled-${id.slice(0, 8)}`,
      title: "",
      type: "news",
      content: { type: "doc", content: [{ type: "paragraph" }] },
      authorId: staff.id
    });
    await audit(tx, { actorId: staff.id, action: "post.create", targetId: id });
  });
  return id;
});

const toData = (row: typeof post.$inferSelect): PostData => ({
  title: row.title,
  slug: row.slug,
  excerpt: row.excerpt,
  type: row.type,
  tags: row.tags,
  featured: row.featured,
  heroImage: row.heroImage,
  content: row.content,
  seoTitle: row.seoTitle,
  seoDescription: row.seoDescription
});

export const getPost = query(z.string(), async (id) => {
  await requireEditor();
  const [row] = await db.select().from(post).where(eq(post.id, id));
  if (!row) error(404, "Post not found.");
  const profiles = await getPublicProfiles([row.authorId]);
  return {
    id: row.id,
    status: row.status,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    hasChanges: row.draft !== null,
    data: row.draft ?? toData(row),
    author: (row.authorId && profiles.get(row.authorId)) || null
  };
});

const postVersion = z.object({ id: z.string(), version: z.date() });

/** Every save sends the whole post, so one based on an outdated version would undo someone else's work. */
function assertCurrent(row: { updatedAt: Date }, version: Date) {
  if (row.updatedAt.getTime() !== version.getTime())
    error(412, "Someone else changed this post while you were editing it.");
}

async function checkData(id: string, data: PostData) {
  assertValidContent(data.content);
  const [taken] = await db
    .select({ id: post.id })
    .from(post)
    .where(and(eq(post.slug, data.slug), ne(post.id, id)));
  if (taken) error(409, "Another post already uses this slug.");
}

/** Autosave. Published posts keep their live version until the changes are published. */
export const savePost = command(
  z.object({ id: z.string(), version: z.date(), data: postData }),
  async ({ id, version, data }) => {
    await requireEditor();
    await checkData(id, data);
    const updatedAt = new Date();
    await db.transaction(async (tx) => {
      // Locked, so a publish in between can't turn this draft save into a live edit.
      const [row] = await tx
        .select({ status: post.status, updatedAt: post.updatedAt })
        .from(post)
        .where(eq(post.id, id))
        .for("update");
      if (!row) error(404, "Post not found.");
      assertCurrent(row, version);
      await tx
        .update(post)
        .set({ updatedAt, ...(row.status === "published" ? { draft: data } : { ...data, draft: null }) })
        .where(eq(post.id, id));
    });
    // The editor reads `hasChanges` from getPost.
    await Promise.all([requested(listPosts, MAX_LISTS).refreshAll(), getPost(id).refresh()]);
    return updatedAt;
  }
);

/** Publishes the given data. Without a date it goes live now; a future date schedules it. */
export const publishPost = command(
  z.object({ id: z.string(), version: z.date(), data: postData, publishedAt: z.date().nullable() }),
  async ({ id, version, data, publishedAt }) => {
    const { staff } = await requireEditor();
    if (!data.title) error(400, "Give the post a title before publishing.");
    await checkData(id, data);
    const updatedAt = new Date();
    const date = await db.transaction(async (tx) => {
      const [row] = await tx
        .select({ publishedAt: post.publishedAt, updatedAt: post.updatedAt })
        .from(post)
        .where(eq(post.id, id))
        .for("update");
      if (!row) error(404, "Post not found.");
      assertCurrent(row, version);
      const date = publishedAt ?? livePublishDate(row.publishedAt);
      await tx
        .update(post)
        .set({ ...data, draft: null, status: "published", publishedAt: date, updatedAt })
        .where(eq(post.id, id));
      await tx.insert(postRevision).values({ id: crypto.randomUUID(), postId: id, data, publishedBy: staff.id });
      await audit(tx, {
        actorId: staff.id,
        action: "post.publish",
        targetId: id,
        details: { title: data.title, publishedAt: date.toISOString() }
      });
      return date;
    });
    invalidate("posts");
    await Promise.all([requested(listPosts, MAX_LISTS).refreshAll(), getPost(id).refresh()]);
    return { publishedAt: date, updatedAt };
  }
);

/** Takes a post offline; any unpublished changes become the working copy. */
export const unpublishPost = command(postVersion, async ({ id, version }) => {
  const { staff } = await requireEditor();
  const updatedAt = new Date();
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(post).where(eq(post.id, id)).for("update");
    if (!row) error(404, "Post not found.");
    assertCurrent(row, version);
    const [taken] = row.draft
      ? await tx
          .select({ id: post.id })
          .from(post)
          .where(and(eq(post.slug, row.draft.slug), ne(post.id, id)))
      : [];
    await tx
      .update(post)
      .set({
        ...row.draft,
        // Another post may have taken the draft's slug since; the live one is still this post's own.
        ...(taken && { slug: row.slug }),
        draft: null,
        status: "draft",
        publishedAt: offlinePublishDate(row.publishedAt),
        updatedAt
      })
      .where(eq(post.id, id));
    await audit(tx, { actorId: staff.id, action: "post.unpublish", targetId: id, details: { title: row.title } });
  });
  invalidate("posts");
  await Promise.all([requested(listPosts, MAX_LISTS).refreshAll(), getPost(id).refresh()]);
  return updatedAt;
});

/** Drops unpublished changes to a published post. */
export const discardChanges = command(postVersion, async ({ id, version }) => {
  await requireEditor();
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ updatedAt: post.updatedAt }).from(post).where(eq(post.id, id)).for("update");
    if (!row) error(404, "Post not found.");
    assertCurrent(row, version);
    await tx.update(post).set({ draft: null }).where(eq(post.id, id));
  });
});

/** Adds a draft to the history, so restoring an older version over it can be undone. */
export const keepDraft = command(z.object({ id: z.string(), data: postData }), async ({ id, data }) => {
  const { staff } = await requireEditor();
  assertValidContent(data.content);
  await db
    .insert(postRevision)
    .values({ id: crypto.randomUUID(), postId: id, data, kind: "draft", publishedBy: staff.id });
});

export const deletePost = command(postVersion, async ({ id, version }) => {
  const { staff } = await requireEditor();
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ title: post.title, updatedAt: post.updatedAt })
      .from(post)
      .where(eq(post.id, id))
      .for("update");
    if (!row) error(404, "Post not found.");
    assertCurrent(row, version);
    await tx
      .delete(moderationCheck)
      .where(
        and(
          eq(moderationCheck.contentType, "comment"),
          inArray(moderationCheck.contentId, tx.select({ id: comment.id }).from(comment).where(eq(comment.postId, id)))
        )
      );
    await tx.delete(post).where(eq(post.id, id));
    await audit(tx, { actorId: staff.id, action: "post.delete", targetId: id, details: { title: row.title } });
  });
  invalidate("posts");
  await requested(listPosts, MAX_LISTS).refreshAll();
});

export const listRevisions = query(z.string(), async (postId) => {
  await requireEditor();
  const rows = await db
    .select({
      id: postRevision.id,
      title: sql<string>`${postRevision.data}->>'title'`,
      kind: postRevision.kind,
      createdAt: postRevision.createdAt,
      publishedBy: postRevision.publishedBy
    })
    .from(postRevision)
    .where(eq(postRevision.postId, postId))
    .orderBy(desc(postRevision.createdAt))
    .limit(50);
  const profiles = await getPublicProfiles(rows.map((row) => row.publishedBy));
  return rows.map((row) => ({ ...row, publishedBy: (row.publishedBy && profiles.get(row.publishedBy)) || null }));
});

export const getRevision = query(z.string(), async (id) => {
  await requireEditor();
  const [row] = await db.select({ data: postRevision.data }).from(postRevision).where(eq(postRevision.id, id));
  if (!row) error(404, "This version no longer exists.");
  return row.data;
});

/** A signed URL to upload a file straight to R2; returns where it will be served from. */
export const createUpload = command(
  z.object({ type: z.string(), size: z.number().int().positive() }),
  async ({ type, size }) => {
    await requireEditor();
    const upload = Object.hasOwn(UPLOAD_TYPES, type) ? UPLOAD_TYPES[type] : undefined;
    if (!upload) error(400, "This file type isn’t supported.");
    if (size > UPLOAD_LIMITS[upload.kind]) {
      error(400, `${upload.kind} files can be at most ${UPLOAD_LIMITS[upload.kind] / 1024 / 1024} MB.`);
    }
    const key = `newsroom/${new Date().getUTCFullYear()}/${crypto.randomUUID()}.${upload.ext}`;
    return presignUpload(key, type, size);
  }
);
