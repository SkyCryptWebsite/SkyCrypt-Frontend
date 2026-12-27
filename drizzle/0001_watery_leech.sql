ALTER TABLE "api_key_request" ADD COLUMN "scopes" text[];--> statement-breakpoint
ALTER TABLE "post_revision" ADD COLUMN "kind" text DEFAULT 'published' NOT NULL;