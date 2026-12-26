<script lang="ts">
  import { page } from "$app/state";
  import { mode } from "mode-watcher";
  import SvelteSeo from "svelte-seo";
  import { JsonLd } from "#lib/components/misc";
  import type { EmbedData } from "#lib/shared/api/orval-generated";
  import { createDiscordEmbed } from "#lib/shared/discordEmbed";
  import { getGenericDescription, getGenericTitle } from "#lib/shared/embedGenerator";
  import { breadcrumbs, serializeInlineJson } from "#lib/shared/seo";

  const { embedData }: { embedData: EmbedData } = $props();
  // Username and cute name first, so UUID and differently cased URLs share the canonical the page rewrites itself to.
  const routeProfile = $derived(embedData.profile_cute_name || page.params.profile);
  const profileIdentifier = $derived(embedData.username || page.params.ign || embedData.uuid || "unknown");
  const canonicalPath = $derived(
    routeProfile
      ? `/stats/${encodeURIComponent(profileIdentifier)}/${encodeURIComponent(routeProfile)}`
      : `/stats/${encodeURIComponent(profileIdentifier)}`
  );
  const canonicalUrl = $derived(`https://sky.shiiyu.moe${canonicalPath}`);
  const seoTitle = $derived(
    embedData.username ? `${getGenericTitle(embedData)} | SkyCrypt` : `${profileIdentifier} | SkyCrypt`
  );
  const seoDescription = $derived(getGenericDescription(embedData));
  const ogTitle = $derived(getGenericTitle(embedData));
  const profileImage = $derived(`https://nmsr.nickac.dev/bust/${embedData.uuid}?y=-20`);
  const themeColor = $derived(
    embedData.rank?.plusColor || embedData.rank?.rankColor || (mode.current === "light" ? "#dbdbdb" : "#282828")
  );

  const profileJsonLd = $derived({
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${canonicalUrl}#profilepage`,
    name: seoTitle,
    description: seoDescription,
    url: canonicalUrl,
    mainEntity: {
      "@type": "Person",
      "@id": `${canonicalUrl}#person`,
      name: profileIdentifier,
      identifier: embedData.uuid || undefined,
      image: profileImage,
      url: canonicalUrl
    },
    breadcrumb: breadcrumbs([{ name: profileIdentifier, item: canonicalUrl }])
  });
</script>

<svelte:head>
  {#if embedData.uuid}
    <link rel="icon" href="https://nmsr.nickac.dev/face/{embedData.uuid}" sizes="32x32" type="image/png" />
  {/if}
  {#if embedData.username}
    <svelte:element this={"script"} id="discord:component-embed" type="application/json">
      {serializeInlineJson(createDiscordEmbed(embedData))}
    </svelte:element>
  {/if}
</svelte:head>

<SvelteSeo
  title={seoTitle}
  description={seoDescription}
  canonical={canonicalUrl}
  openGraph={{
    title: ogTitle,
    description: seoDescription,
    url: canonicalUrl,
    type: "profile",
    profile: {
      username: embedData.username
    },
    images: [
      {
        url: profileImage,
        width: 512,
        height: 512,
        alt: embedData.username || "Player Avatar"
      }
    ],
    site_name: `SkyCrypt • v${__NPM_PACKAGE_VERSION__}`
  }}
  twitter={{
    card: "summary",
    image: profileImage,
    imageAlt: embedData.username || "Player Avatar",
    title: ogTitle,
    description: seoDescription
  }}
  {themeColor} />

<JsonLd data={profileJsonLd} />
