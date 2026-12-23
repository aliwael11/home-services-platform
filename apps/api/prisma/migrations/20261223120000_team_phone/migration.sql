-- US-29: the work number customers can call while their job is active. Stored as E.164.
ALTER TABLE "teams" ADD COLUMN "phone" VARCHAR(16);
