CREATE TABLE "moderation_check" (
	"content_type" text NOT NULL,
	"content_id" text NOT NULL,
	"user_id" text NOT NULL,
	"model" text NOT NULL,
	"scores" jsonb NOT NULL,
	"checked_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "moderation_check_content_type_content_id_pk" PRIMARY KEY("content_type","content_id")
);
--> statement-breakpoint
ALTER TABLE "moderation_check" ADD CONSTRAINT "moderation_check_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "moderation_check_userId_idx" ON "moderation_check" USING btree ("user_id");