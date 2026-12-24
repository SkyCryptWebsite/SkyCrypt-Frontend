# AI moderation

- `checkContent` (`src/lib/server/moderation.ts`) asks Jev, a decision model on OpenRouter, how likely each rule is broken and stores the scores in `moderation_check`. It covers API access requests, rate limit requests and comments. Staff see the flags; the AI never approves or denies a request, because a denial starts a reapply cooldown.
- To check a new kind of content, add its questions to `MODERATION_POLICIES` (`moderation-policies.ts`) and its labels to `MODERATION_RULES` (`src/lib/shared/moderation.ts`), save the content, then call `checkContent`. Delete its check wherever the content is deleted.
- Content that publishes itself follows comments (`publishIfClean` in `src/lib/server/comments.ts`): save it as held, and publish only when the check returns scores without flags. `null` means unchecked, so keep it held. Check edits again, or people swap harmless text for something else afterwards. Held comments can't be edited, so staff never approve a text that changed while they read it.
- Comments also go to OpenAI `omni-moderation-latest` (`checkComment`), only for its self-harm scores: Jev missed a suicidal message it caught, and its violence score flags normal game talk. Its scores run low, hence `SELF_HARM_THRESHOLD`. Without both API keys, every comment waits for staff.
- Links always hold a comment (`hasLink`), because the models can't open them.
- On 209 made-up comments (24 December 2026) the comment rules caught 118 of 119 bad ones and held 4 of 90 good ones.
- Decided for guides, not built yet: staff approve every guide at first. No automatic removal until staff agree with the flags. Jev's image input isn't production-ready.
- The model reads questions literally and can't count, compare dates or open links; do those in code. Describe both answers, then try the question on made-up clean and bad examples before shipping. Switching models needs the same retest.
- The request rules follow the API policy (`src/routes/(pages)/api-policy/+page.md`) and the comment rules the terms of service, so change both together. Don't send the policy itself or ask "does this break the policy?": on 90 real requests the policy text didn't improve the rules, and that one question flagged 15 of 42 approved requests instead of 4.
- Staff can check a pending request that wasn't checked with "Check with AI" (`checkRequest`). Checks of the same text barely differ, so there's no button to repeat one.
- Never send names, IDs or IP addresses, and keep `provider.zdr`: the privacy policy promises both. Update the policy before a new kind of content is sent.
