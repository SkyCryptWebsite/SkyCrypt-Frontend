<script lang="ts">
  import { afterNavigate, refreshAll } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { getNewsroomNotifications } from "$ctx";
  import TypeBadge from "$src/lib/components/newsroom/TypeBadge.svelte";
  import { Badge } from "$ui/badge";
  import { Button } from "$ui/button";
  import { Skeleton } from "$ui/skeleton";
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import Star from "@lucide/svelte/icons/star";
  import Comments from "#lib/components/comments/Comments.svelte";
  import CommentsLink from "#lib/components/comments/CommentsLink.svelte";
  import PostReactions from "#lib/components/comments/PostReactions.svelte";
  import { CommentThread } from "#lib/components/comments/thread.svelte.js";
  import { JsonLd, PageSeo } from "#lib/components/misc";
  import UserChip from "#lib/components/misc/UserChip.svelte";
  import { formatPostDate } from "#lib/components/newsroom/post-date";
  import { breadcrumbs, SITE_URL } from "#lib/shared/seo";
  import { cn } from "#lib/shared/utils";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();
  const notifications = getNewsroomNotifications();

  const post = $derived(data.post);
  const postId = $derived(post.id);
  const thread = $derived(new CommentThread(postId));
  const displayName = $derived(post.author?.minecraft?.username ?? post.author?.name ?? "SkyCrypt");
  const hero = $derived(post.heroImage);
  const heroAlt = $derived(hero?.alt || post.title);
  const seoTitle = $derived(post.seoTitle || post.title);
  const description = $derived(post.seoDescription || post.excerpt || post.title);
  const url = $derived(`${SITE_URL}/newsroom/${post.slug}`);

  const containerClass = "rounded-xl border glass";

  const markCurrentPostSeen = () => {
    if (!data.preview) notifications.markPostSeen(data.post);
  };

  afterNavigate(markCurrentPostSeen);

  const articleJsonLd = $derived({
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": `${url}#article`,
    headline: post.title,
    description,
    url,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    image: hero ? [hero.url] : undefined,
    author: {
      "@type": "Person",
      name: displayName
    },
    publisher: {
      "@type": "Organization",
      name: "SkyCrypt",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/img/skycrypt-logo.avif`
      }
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url
    }
  } as const);

  const breadcrumbJsonLd = $derived({
    "@context": "https://schema.org",
    ...breadcrumbs([
      { name: "Newsroom", item: `${SITE_URL}/newsroom` },
      { name: post.title, item: url }
    ])
  });
</script>

<PageSeo
  title="{seoTitle} | SkyCrypt"
  ogTitle={seoTitle}
  {description}
  {url}
  type="article"
  image={{ ...hero, alt: heroAlt }}
  card="summary_large_image"
  article={{ published_time: post.publishedAt ?? undefined, author: [displayName] }}
  noindex={data.preview}
  nofollow={data.preview} />

<JsonLd data={articleJsonLd} />
<JsonLd data={breadcrumbJsonLd} />

<article class="mx-auto flex max-w-3xl flex-col gap-4 px-[max(1.25rem,env(safe-area-inset-right))] py-8">
  <Button href={resolve("newsroom")} variant="outline" class="w-fit glass performance:bg-muted!">
    <ArrowLeft class="size-4" />Newsroom
  </Button>

  {#if data.preview}
    <div
      role="status"
      class="rounded-xl border bg-destructive px-4 py-2.5 text-center text-sm font-bold tracking-wide text-foreground">
      Draft preview - not visible to public
    </div>
  {/if}

  {#if hero}
    <div class="aspect-video overflow-hidden rounded-xl border">
      <img
        src={hero.url}
        alt={heroAlt}
        width={hero.width}
        height={hero.height}
        fetchpriority="high"
        class="size-full object-cover" />
    </div>
  {/if}

  <header class={cn("flex flex-col gap-4 p-4 md:p-8", containerClass)}>
    <div class="flex items-center gap-2">
      <TypeBadge type={post.type} />
      {#if post.featured}
        <Badge
          variant="default"
          class="border border-accent-2/15 bg-accent-2/15 font-semibold tracking-wide text-accent-2 uppercase">
          <Star class="size-3 fill-accent-2" />
          Featured
        </Badge>
      {/if}
    </div>
    <h1 class="text-4xl leading-tight font-bold wrap-break-word text-foreground max-[22rem]:text-3xl md:text-5xl">
      {post.title}
    </h1>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <UserChip profile={post.author} size="lg" class="font-semibold text-foreground" />
      <time datetime={post.publishedAt ?? undefined} class="text-foreground/80">
        {formatPostDate(post.publishedAt)}
      </time>
      {#if !data.preview}<CommentsLink {thread} />{/if}
    </div>
    {#if post.tags.length > 0}
      <div class="flex flex-wrap gap-1.5">
        {#each post.tags as tag (tag)}
          <Badge variant="outline">#{tag}</Badge>
        {/each}
      </div>
    {/if}
  </header>

  <div class={cn("p-4 md:p-8", containerClass)}>
    <div class="typeset typeset-article max-w-[37em]">
      <!-- Safe as raw HTML: renderContent builds it on the server from the editor schema. -->
      {@html post.html}
    </div>
  </div>

  {#if !data.preview}
    <!-- Loaded in the browser: everyone gets the same cached page, and these differ per user. -->
    {#key post.id}
      <section
        id="comments"
        class={cn("flex scroll-mt-16 flex-col gap-6 p-4 md:p-8", containerClass)}
        aria-label="Reactions and comments">
        <svelte:boundary>
          <PostReactions postId={post.id} />
          <Comments {thread} />
          {#snippet pending()}
            <div class="flex flex-col gap-6" role="status" aria-label="Loading comments">
              <Skeleton class="h-9 w-40 rounded-xl" />
              <Skeleton class="h-7 w-32" />
              <Skeleton class="h-28 w-full rounded-xl" />
            </div>
          {/snippet}
          {#snippet failed(_, reset)}
            <div class="flex flex-col items-start gap-3 text-sm text-foreground/80">
              The comments couldn’t be loaded.
              <Button
                variant="outline"
                onclick={async () => {
                  await refreshAll();
                  reset();
                }}>
                Try again
              </Button>
            </div>
          {/snippet}
        </svelte:boundary>
      </section>
    {/key}
  {/if}
</article>
