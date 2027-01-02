-- The last message of the chat of their club that a member has read.
ALTER TABLE club_members ADD COLUMN read_message bigint NOT NULL DEFAULT 0;
