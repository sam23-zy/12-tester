CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `articles` ADD `published_by` text;--> statement-breakpoint
ALTER TABLE `runs` ADD `auto_published` integer DEFAULT 0 NOT NULL;