-- Migration: sync_missing_columns
-- Adds columns that were in schema.prisma but missing from migration history

-- employees: voluntary_pf
ALTER TABLE "employees" ADD COLUMN IF NOT EXISTS "voluntary_pf" BOOLEAN DEFAULT false;

-- leave_types: allow_encashment
ALTER TABLE "leave_types" ADD COLUMN IF NOT EXISTS "allow_encashment" BOOLEAN DEFAULT false;

-- leave_settlements: month + payroll_run_id
ALTER TABLE "leave_settlements" ADD COLUMN IF NOT EXISTS "month" VARCHAR(20) NOT NULL DEFAULT 'YEARLY';
ALTER TABLE "leave_settlements" ADD COLUMN IF NOT EXISTS "payroll_run_id" INTEGER;

-- leave_settlements: unique index
CREATE UNIQUE INDEX IF NOT EXISTS "leave_settlements_employee_id_leave_type_id_fiscal_year_month_key"
  ON "leave_settlements"("employee_id", "leave_type_id", "fiscal_year", "month");

-- payslips: contribution scheme columns
ALTER TABLE "payslips" ADD COLUMN IF NOT EXISTS "sst_amount" DECIMAL(12,2) DEFAULT 0;
ALTER TABLE "payslips" ADD COLUMN IF NOT EXISTS "pf_employee" DECIMAL(12,2) DEFAULT 0;
ALTER TABLE "payslips" ADD COLUMN IF NOT EXISTS "pf_employer" DECIMAL(12,2) DEFAULT 0;
