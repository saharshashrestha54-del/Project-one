-- Add contribution scheme columns to payslips table
ALTER TABLE "payslips" ADD COLUMN "sst_amount" DECIMAL(12,2) DEFAULT 0;
ALTER TABLE "payslips" ADD COLUMN "pf_employee" DECIMAL(12,2) DEFAULT 0;
ALTER TABLE "payslips" ADD COLUMN "pf_employer" DECIMAL(12,2) DEFAULT 0;
