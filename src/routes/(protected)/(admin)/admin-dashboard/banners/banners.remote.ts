import { isDeepStrictEqual } from "node:util";
import { command, query } from "$app/server";
import { error } from "@sveltejs/kit";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { audit, requireStaff } from "#lib/server/admin";
import { db } from "#lib/server/db";
import { banner } from "#lib/server/db/schema";
import { publish } from "#lib/server/live";
import { getPublicProfiles } from "#lib/server/public-profile";
import { assertValidContent, renderContent } from "#lib/server/rich-text";
import { bannerData, excerpt, type BannerData } from "#lib/shared/newsroom";

const requireEditor = () => requireStaff({ content: ["manage"] });

type Row = typeof banner.$inferSelect;
const sameVersion = (row: Row, version: Date) => row.updatedAt.getTime() === version.getTime();
const bannerFields = ({ content, variant, dismissible, enabled, startsAt, endsAt }: Row): BannerData => ({
  content,
  variant,
  dismissible,
  enabled,
  startsAt,
  endsAt
});

export const listBanners = query(async () => {
  await requireEditor();
  const rows = await db.select().from(banner).orderBy(desc(banner.createdAt));
  const profiles = await getPublicProfiles(rows.map((row) => row.createdBy));
  return rows.map((row) => ({
    ...row,
    html: renderContent(row.content),
    author: (row.createdBy && profiles.get(row.createdBy)) || null
  }));
});

export const saveBanner = command(
  // `version` is null for a new banner. The browser picks its id, so sending it again can't create a second one.
  z.object({ id: z.uuid(), version: z.date().nullable(), data: bannerData }),
  async ({ id, version, data }) => {
    const { staff } = await requireEditor();
    assertValidContent(data.content, "banner");
    await db.transaction(async (tx) => {
      const [row] = await tx.select().from(banner).where(eq(banner.id, id)).for("update");
      if (row && !(version ? sameVersion(row, version) : row.createdBy === staff.id)) {
        // The same data means an earlier attempt arrived but its response got lost.
        if (isDeepStrictEqual(bannerFields(row), data)) return;
        error(412, "Someone else changed this banner while you were editing it. Close it and open it again.");
      }
      if (!row && version) error(404, "Banner not found.");
      if (row) await tx.update(banner).set(data).where(eq(banner.id, id));
      else await tx.insert(banner).values({ id, ...data, createdBy: staff.id });
      await audit(tx, {
        actorId: staff.id,
        action: row ? "banner.update" : "banner.create",
        targetId: id,
        details: { text: excerpt(data.content) }
      });
    });
    publish("banners");
    await listBanners().refresh();
  }
);

export const deleteBanner = command(z.object({ id: z.string(), version: z.date() }), async ({ id, version }) => {
  const { staff } = await requireEditor();
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(banner).where(eq(banner.id, id)).for("update");
    if (!row) error(404, "Banner not found.");
    if (!sameVersion(row, version)) error(412, "Someone else just changed this banner. Reload the page to see it.");
    await tx.delete(banner).where(eq(banner.id, id));
    await audit(tx, {
      actorId: staff.id,
      action: "banner.delete",
      targetId: id,
      details: { text: excerpt(row.content) }
    });
  });
  publish("banners");
  await listBanners().refresh();
});
