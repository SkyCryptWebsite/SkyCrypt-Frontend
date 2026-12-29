# Newsroom and rich text

- Posts and banners live in `src/lib/server/db/schema/content.schema.ts`, managed under `admin-dashboard/posts` and `admin-dashboard/banners` and gated by the `content: ["manage"]` permission. A published post keeps its live columns while edits autosave to `draft`; every publish writes a `post_revision`.
- Edra (Tiptap v3) is vendored in `src/lib/components/edra/`; edit it directly. `getContentExtensions()` is the server-safe schema and must not import `.svelte` files. Its node names and attributes must match the editor's.
- Store editor JSON. Call `assertValidContent` (`src/lib/server/rich-text.ts`) before every save; it checks the schema and allows only safe links and embed hosts. Render with `renderContent` on the server. Never render user content with the editor on public pages.
- Show users with `UserChip` (`src/lib/components/misc/`) and `getPublicProfiles` (`src/lib/server/public-profile.ts`). Keep private fields out of `PublicProfile`.
- Banners and the new-post toast refresh on navigation and every few minutes (`src/routes/+layout.svelte`). Call `invalidate()` from `src/lib/server/newsroom-cache.ts` after changing posts or banners.
- Don't use `query.live` for something every page shows. Each open tab held two streams, and on 29 December 2026 they used up nginx's connections and visitors got Cloudflare 525 errors.
- Reactions and comments (`src/lib/shared/comments.remote.ts`, `src/lib/components/comments/`) load in the browser behind a `<svelte:boundary>` with a `pending` snippet: post pages are cached for everyone, and these differ per user. Rendering them on the server would put one visitor's view in the cache.
- `REACTIONS` in `src/lib/shared/comments.ts` holds the emojis, to be replaced by custom icons.
- `src/lib/server/comment-order.ts` sorts comments (by default like Reddit's "best"), splits them into pages and folds the replies to disliked ones. A reaction updates only its own comment in the browser (`setReactions`): loading the list again would sort it anew and move comments away while someone reads.
- Delete comments only through `deleteComments` (`src/lib/server/comments.ts`): it keeps replies in place and deletes the AI check.
- Uploads go to Cloudflare R2; see `.env.example`.
