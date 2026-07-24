-- DropForeignKey
ALTER TABLE "public_holidays" DROP CONSTRAINT "public_holidays_group_id_fkey";

-- DropIndex
DROP INDEX "leave_settlements_employee_id_fiscal_year_idx";

-- DropIndex
DROP INDEX "leave_settlements_employee_id_leave_type_id_fiscal_year_key";

-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "pf_number" VARCHAR(50);

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "pf_number" VARCHAR(50),
ADD COLUMN     "ssf_number" VARCHAR(50);

-- CreateIndex
CREATE INDEX "leave_settlements_employee_id_fiscal_year_month_idx" ON "leave_settlements"("employee_id", "fiscal_year", "month");

-- AddForeignKey
ALTER TABLE "public_holidays" ADD CONSTRAINT "public_holidays_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "employee_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "leave_settlements_employee_id_leave_type_id_fiscal_year_month_k" RENAME TO "leave_settlements_employee_id_leave_type_id_fiscal_year_mon_key";
