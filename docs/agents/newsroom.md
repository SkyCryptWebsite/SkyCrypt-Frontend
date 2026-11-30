# Newsroom and rich text

- Posts and banners live in `src/lib/server/db/schema/content.schema.ts`, managed under `admin-dashboard/posts` and `admin-dashboard/banners` and gated by the `content: ["manage"]` permission. A published post keeps its live columns while edits autosave to `draft`; every publish writes a `post_revision`.
- Edra (Tiptap v3) is vendored in `src/lib/components/edra/`; edit it directly. `getContentExtensions()` is the server-safe schema and must not import `.svelte` files. Its node names and attributes must match the editor's.
- Store editor JSON. Call `assertValidContent` (`src/lib/server/rich-text.ts`) before every save; it checks the schema and allows only safe links and embed hosts. Render with `renderContent` on the server. Never render user content with the editor on public pages.
- Show users with `UserChip` (`src/lib/components/misc/`) and `getPublicProfiles` (`src/lib/server/public-profile.ts`). Keep private fields out of `PublicProfile`.
- Live data uses `query.live` with `watch()` from `src/lib/server/live.ts`. Call `publish()` after changing posts or banners so open pages update.
- Uploads go to Cloudflare R2; see `.env.example`.
