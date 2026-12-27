-- Beta and stable share this database, so columns the code stopped using are only dropped after stable stopped too:
-- discord_profile.synced_at, patreon_creator_token.updated_at, profile_emoji.updated_at, api_key_request.updated_at,
-- rate_limit_request.updated_at, post.created_at and patreon_membership.campaign_id, currently_entitled_amount_cents,
-- verified_at, created_at, updated_at.
DROP INDEX "patreon_membership_patreonUserId_idx";--> statement-breakpoint
ALTER TABLE "patreon_membership" ALTER COLUMN "campaign_id" DROP NOT NULL;
