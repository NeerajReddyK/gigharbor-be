-- This is an empty migration.
ALTER TABLE "Reviews" ADD CONSTRAINT rating_1_and_5 CHECK ("rating" >= 1 AND "rating" <= 5);