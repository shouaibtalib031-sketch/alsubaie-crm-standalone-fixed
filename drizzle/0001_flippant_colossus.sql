CREATE TABLE `customers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`phone` varchar(32),
	`email` varchar(320),
	`company` varchar(255),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`type` enum('new_ticket','sla_warning','sla_breach','status_change','system') NOT NULL,
	`title` varchar(500) NOT NULL,
	`message` text NOT NULL,
	`ticketId` int,
	`isRead` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sla_rules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`priority` enum('urgent','high','medium','low') NOT NULL,
	`responseTimeHours` float NOT NULL,
	`resolutionTimeHours` float NOT NULL,
	`isActive` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sla_rules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ticket_comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticketId` int NOT NULL,
	`authorId` int,
	`authorName` varchar(255),
	`content` text NOT NULL,
	`isInternal` boolean DEFAULT false,
	`isAiGenerated` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ticket_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticketNumber` varchar(32) NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`status` enum('new','open','in_progress','resolved','closed') NOT NULL DEFAULT 'new',
	`priority` enum('urgent','high','medium','low') NOT NULL DEFAULT 'medium',
	`category` enum('complaint','request','inquiry','suggestion','other') NOT NULL DEFAULT 'inquiry',
	`channel` enum('whatsapp','email','web_form','phone','other') NOT NULL DEFAULT 'web_form',
	`customerId` int,
	`assignedTo` int,
	`satisfactionRating` int,
	`slaDeadline` timestamp,
	`slaBreached` boolean DEFAULT false,
	`resolvedAt` timestamp,
	`closedAt` timestamp,
	`aiCategory` varchar(255),
	`aiSuggestedReply` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tickets_id` PRIMARY KEY(`id`),
	CONSTRAINT `tickets_ticketNumber_unique` UNIQUE(`ticketNumber`)
);
