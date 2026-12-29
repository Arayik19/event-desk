ALTER TABLE "agent_runs" ADD COLUMN "decision" jsonb;--> statement-breakpoint
ALTER TABLE "agent_runs" ADD COLUMN "is_replay" boolean DEFAULT false NOT NULL;