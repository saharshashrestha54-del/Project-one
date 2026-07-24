-- 1. Set a default value for any existing NULL contract types (e.g., 'CONTRACT')
UPDATE "employees" SET "contract_type" = 'CONTRACT' WHERE "contract_type" IS NULL;

-- 2. Alter the column to NOT NULL
ALTER TABLE "employees" ALTER COLUMN "contract_type" SET NOT NULL;
