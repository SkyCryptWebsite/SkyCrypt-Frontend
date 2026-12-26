<script lang="ts">
  import SvelteSeo from "svelte-seo";
  import { SITE_URL } from "#lib/shared/seo";

  type Props = {
    title: string;
    description: string;
    /** Canonical URL. */
    url: string;
    ogTitle?: string;
    ogDescription?: string;
    type?: "website" | "article";
    image?: { url?: string; width?: number; height?: number; alt: string };
    card?: "summary" | "summary_large_image";
    article?: { published_time?: string; author: string[] };
    noindex?: boolean;
    nofollow?: boolean;
  };

  const {
    title,
    description,
    url,
    ogTitle = title,
    ogDescription = description,
    type = "website",
    image = { url: `${SITE_URL}/img/skycrypt-logo.avif`, width: 500, height: 500, alt: "SkyCrypt Logo" },
    card = "summary",
    article,
    noindex,
    nofollow
  }: Props = $props();
</script>

<SvelteSeo
  {title}
  {description}
  canonical={url}
  {noindex}
  {nofollow}
  openGraph={{
    type,
    title: ogTitle,
    description: ogDescription,
    url,
    site_name: "SkyCrypt",
    images: image.url ? [image] : [],
    article
  }}
  twitter={{ card, title: ogTitle, description: ogDescription, image: image.url, imageAlt: image.alt }} />
