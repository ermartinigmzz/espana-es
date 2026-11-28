CREATE TABLE `feedback` (
 `id` text PRIMARY KEY NOT NULL,
 `category` text NOT NULL CHECK (`category` IN ('idea', 'problem', 'design', 'answer')),
 `message` text NOT NULL,
 `page` text NOT NULL,
 `created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `feedback_created_at_idx` ON `feedback` (`created_at`);
