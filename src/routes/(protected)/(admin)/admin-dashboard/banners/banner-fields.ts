import type { BannerData } from "#lib/shared/newsroom";

/** What an editor can change on a banner, without the rest of its row. */
export const bannerFields = ({ content, variant, dismissible, enabled, startsAt, endsAt }: BannerData): BannerData => ({
  content,
  variant,
  dismissible,
  enabled,
  startsAt,
  endsAt
});
