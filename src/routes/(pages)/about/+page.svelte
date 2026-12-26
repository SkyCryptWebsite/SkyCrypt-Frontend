<script lang="ts">
  import { PUBLIC_COMMIT_HASH, PUBLIC_DISCORD_INVITE, PUBLIC_PATREON } from "$app/env/public";
  import { resolve } from "$app/paths";
  import { Spinner } from "$ui/spinner";
  import { PageSeo } from "#lib/components/misc";
  import { getSourceInfo } from "#lib/shared/api/skycrypt-api.remote";
  import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "#lib/shared/seo";
</script>

<PageSeo
  title="About | SkyCrypt"
  description="SkyCrypt is a free, open-source stats viewer for Hypixel SkyBlock."
  url="{SITE_URL}/about"
  ogTitle={SITE_TITLE}
  ogDescription={SITE_DESCRIPTION} />

<h1>About SkyCrypt</h1>

<p>SkyCrypt is a free, open-source stats viewer for Hypixel SkyBlock.</p>

<p>
  The original project, <a href="https://sky.lea.moe">sky.lea.moe</a>, was created by
  <a href="https://github.com/LeaPhant" target="_blank" rel="noreferrer">LeaPhant</a>. Thanks for all of what you've
  done Lea!
</p>

<h2>Get involved</h2>

<!-- eslint-disable svelte/no-navigation-without-resolve -- external links -->
<ul>
  <li>
    Join our community, report bugs and suggest features on
    <a href={PUBLIC_DISCORD_INVITE} target="_blank" rel="noreferrer">Discord</a>.
  </li>
  <li>
    Contribute to the code on <a href="https://github.com/SkyCryptWebsite" target="_blank" rel="noreferrer">GitHub</a>.
  </li>
  <li>Support SkyCrypt by donating on <a href={PUBLIC_PATREON} target="_blank" rel="noreferrer">Patreon</a>.</li>
</ul>
<!-- eslint-enable svelte/no-navigation-without-resolve -->

<h2>Open source</h2>

<p>
  SkyCrypt Frontend is open source under GNU AGPLv3. View the source on
  <a href="https://github.com/SkyCryptWebsite/SkyCrypt-Frontend" target="_blank" rel="noreferrer">GitHub</a>.
</p>

<h2>Used resources</h2>

<p>
  SkyCrypt uses textures, data and libraries made by others. See the full list of
  <a href="https://github.com/SkyCryptWebsite/SkyCrypt-Frontend#credits" target="_blank" rel="noreferrer">
    used resources
  </a>
  on GitHub.
</p>

<h2>Version</h2>

<p>
  Frontend version
  <a
    href="https://github.com/SkyCryptWebsite/SkyCrypt-Frontend/releases/tag/v{__NPM_PACKAGE_VERSION__}"
    target="_blank"
    rel="noreferrer">
    {__NPM_PACKAGE_VERSION__}
  </a>
  {#if PUBLIC_COMMIT_HASH}
    <span class="opacity-50">
      (<a
        href="https://github.com/SkyCryptWebsite/SkyCrypt-Frontend/commit/{PUBLIC_COMMIT_HASH}"
        target="_blank"
        rel="noreferrer">
        {PUBLIC_COMMIT_HASH}
      </a>)
    </span>
  {/if}
</p>

<svelte:boundary>
  {#snippet failed()}{/snippet}
  {#snippet pending()}
    <p class="flex items-center gap-2"><Spinner /> Loading backend version information</p>
  {/snippet}
  {const backend = await getSourceInfo()}
  {#if backend?.commit}
    <p>
      Backend version
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external link -->
      <a href="{backend.repository}/commit/{backend.commit}" target="_blank" rel="noreferrer">
        {backend.commit.slice(0, 7)}
      </a>
    </p>
  {/if}
</svelte:boundary>

<p>Prerender version <code class="break-all select-text">{__PRERENDER_VERSION__}</code></p>

<h2>Legal</h2>

<ul>
  <li><a href={resolve("/(pages)/terms-of-service")}>Terms of Service</a></li>
  <li><a href={resolve("/(pages)/privacy-policy")}>Privacy Policy</a></li>
  <li><a href={resolve("/(pages)/api-policy")}>API Policy</a></li>
</ul>
