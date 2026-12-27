ALTER TABLE "discord_profile" DROP COLUMN "synced_at";--> statement-breakpoint
ALTER TABLE "patreon_creator_token" DROP COLUMN "updated_at";--> statement-breakpoint
ALTER TABLE "profile_emoji" DROP COLUMN "updated_at";--> statement-breakpoint
ALTER TABLE "api_key_request" DROP COLUMN "updated_at";--> statement-breakpoint
ALTER TABLE "rate_limit_request" DROP COLUMN "updated_at";--> statement-breakpoint
ALTER TABLE "post" DROP COLUMN "created_at";--> statement-breakpoint
ALTER TABLE "patreon_membership" DROP COLUMN "campaign_id", DROP COLUMN "currently_entitled_amount_cents", DROP COLUMN "verified_at", DROP COLUMN "created_at", DROP COLUMN "updated_at";
