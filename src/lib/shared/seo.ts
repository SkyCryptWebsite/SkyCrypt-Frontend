/** The stable site, also on beta: canonical URLs there have to point to stable. */
export const SITE_URL = "https://sky.shiiyu.moe";
export const SITE_TITLE = "SkyCrypt | Hypixel SkyBlock Profile Viewer";
export const SITE_DESCRIPTION =
  "Check any Hypixel SkyBlock player's networth, skills, dungeons and more by their Minecraft username. A beautiful site for sharing your SkyBlock profile 🍣";

// X doesn't show AVIF images in link previews.
export const NEWSROOM_IMAGE = {
  url: `${SITE_URL}/img/newsroom.jpg`,
  width: 1200,
  height: 630,
  alt: "SkyCrypt Newsroom"
};

export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: "SkyCrypt",
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  publisher: {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "SkyCrypt",
    url: SITE_URL,
    logo: `${SITE_URL}/img/skycrypt-logo.avif`
  }
};

/** The path below the homepage, for JSON-LD. */
export const breadcrumbs = (crumbs: { name?: string; item: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", item: `${SITE_URL}/` }, ...crumbs].map((crumb, index) => ({
    "@type": "ListItem",
    position: index + 1,
    ...crumb
  }))
});

/** Stops `</script>` in the data from closing the tag, and Svelte's SSR escaping of `&` from changing the JSON. */
export const serializeInlineJson = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
