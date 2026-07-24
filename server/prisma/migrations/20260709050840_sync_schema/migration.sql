-- AlterTable
ALTER TABLE "employee_allowances" ADD COLUMN     "is_recurring" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "pan_number" VARCHAR(50);
