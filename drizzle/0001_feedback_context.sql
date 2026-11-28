ALTER TABLE `feedback` ADD COLUMN `user_message` text;
--> statement-breakpoint
ALTER TABLE `feedback` ADD COLUMN `bot_response` text;
--> statement-breakpoint
ALTER TABLE `feedback` ADD COLUMN `url` text;
--> statement-breakpoint
ALTER TABLE `feedback` ADD COLUMN `user_agent` text;
--> statement-breakpoint
ALTER TABLE `feedback` ADD COLUMN `client_timestamp` text;
--> statement-breakpoint
ALTER TABLE `feedback` ADD COLUMN `notification_status` text NOT NULL DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE `feedback` ADD COLUMN `notified_at` text;
--> statement-breakpoint
ALTER TABLE `feedback` ADD COLUMN `github_issue_url` text;
