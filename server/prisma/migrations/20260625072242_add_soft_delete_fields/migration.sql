/*
  Warnings:

  - You are about to drop the column `reviewed_at` on the `leave_requests` table. All the data in the column will be lost.
  - You are about to drop the column `reviewed_by` on the `leave_requests` table. All the data in the column will be lost.
  - The `role` column on the `users` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[tenant_id,month,year]` on the table `payroll_runs` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[payroll_run_id,employee_id]` on the table `payslips` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `days_requested` to the `leave_requests` table without a default value. This is not possible if the table is not empty.
  - Made the column `status` on table `leave_requests` required. This step will fail if there are existing NULL values in that column.
  - Made the column `payroll_run_id` on table `payslips` required. This step will fail if there are existing NULL values in that column.
  - Made the column `employee_id` on table `payslips` required. This step will fail if there are existing NULL values in that column.
  - Changed the type of `role` on the `user_branch_roles` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'HR', 'DEPARTMENT_HEAD', 'EMPLOYEE');

-- DropForeignKey
ALTER TABLE "leave_requests" DROP CONSTRAINT "leave_requests_handover_to_employee_id_fkey";

-- DropForeignKey
ALTER TABLE "leave_requests" DROP CONSTRAINT "leave_requests_reviewed_by_fkey";

-- AlterTable
ALTER TABLE "branches" ADD COLUMN     "ward_registration_number" VARCHAR(50);

-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "cit_contribution_amount" DECIMAL(12,2) DEFAULT 0,
ADD COLUMN     "cit_number" VARCHAR(50),
ADD COLUMN     "contract_document" TEXT,
ADD COLUMN     "contract_type" VARCHAR(50),
ADD COLUMN     "custom_clock_in" VARCHAR(10),
ADD COLUMN     "custom_clock_out" VARCHAR(10),
ADD COLUMN     "date_of_birth" DATE,
ADD COLUMN     "profile_picture" TEXT,
ADD COLUMN     "qualification_certificate" TEXT,
ADD COLUMN     "qualification_document" TEXT,
ADD COLUMN     "shift_id" INTEGER,
ADD COLUMN     "ssf_number" VARCHAR(50);

-- AlterTable
ALTER TABLE "leave_requests" DROP COLUMN "reviewed_at",
DROP COLUMN "reviewed_by",
ADD COLUMN     "cancelled_at" TIMESTAMP(6),
ADD COLUMN     "days_requested" DECIMAL(5,1) NOT NULL,
ADD COLUMN     "dept_head_id" INTEGER,
ADD COLUMN     "dept_head_note" TEXT,
ADD COLUMN     "dept_head_reviewed_at" TIMESTAMP(6),
ADD COLUMN     "dept_head_status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "duration_type" VARCHAR(20) NOT NULL DEFAULT 'FULL_DAY',
ADD COLUMN     "half_day_period" VARCHAR(20),
ADD COLUMN     "hr_note" TEXT,
ADD COLUMN     "hr_reviewed_at" TIMESTAMP(6),
ADD COLUMN     "hr_reviewer_id" INTEGER,
ADD COLUMN     "hr_status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "is_extra" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "leave_type_id" INTEGER,
ALTER COLUMN "status" SET NOT NULL,
ALTER COLUMN "status" SET DATA TYPE VARCHAR(30);

-- AlterTable
ALTER TABLE "payroll_runs" ADD COLUMN     "deleted_at" TIMESTAMP(6),
ADD COLUMN     "deleted_by" INTEGER,
ADD COLUMN     "employee_count" INTEGER DEFAULT 0,
ADD COLUMN     "finalized_at" TIMESTAMP(6),
ADD COLUMN     "finalized_by" INTEGER,
ADD COLUMN     "generated_by" INTEGER,
ADD COLUMN     "is_active" BOOLEAN DEFAULT true,
ADD COLUMN     "is_deleted" BOOLEAN DEFAULT false,
ADD COLUMN     "terminated_at" TIMESTAMP(6),
ADD COLUMN     "terminated_by" INTEGER,
ADD COLUMN     "total_cit" DECIMAL(14,2) DEFAULT 0,
ADD COLUMN     "total_ssf" DECIMAL(14,2) DEFAULT 0;

-- AlterTable
ALTER TABLE "payslips" ADD COLUMN     "absent_days" INTEGER DEFAULT 0,
ADD COLUMN     "absent_deduction" DECIMAL(12,2) DEFAULT 0,
ADD COLUMN     "allowances" DECIMAL(12,2) DEFAULT 0,
ADD COLUMN     "cit_amount" DECIMAL(12,2) DEFAULT 0,
ADD COLUMN     "is_manual_override" BOOLEAN DEFAULT false,
ADD COLUMN     "leave_encashment" DECIMAL(12,2) DEFAULT 0,
ADD COLUMN     "other_deductions" DECIMAL(12,2) DEFAULT 0,
ADD COLUMN     "override_notes" TEXT,
ADD COLUMN     "ssf_employee" DECIMAL(12,2) DEFAULT 0,
ADD COLUMN     "ssf_employer" DECIMAL(12,2) DEFAULT 0,
ADD COLUMN     "status" VARCHAR(20) DEFAULT 'DRAFT',
ADD COLUMN     "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "payroll_run_id" SET NOT NULL,
ALTER COLUMN "employee_id" SET NOT NULL;

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "address" VARCHAR(255),
ADD COLUMN     "location" VARCHAR(100),
ADD COLUMN     "pan_number" VARCHAR(50),
ADD COLUMN     "ward_registration_number" VARCHAR(50);

-- AlterTable
ALTER TABLE "user_branch_roles" DROP COLUMN "role",
ADD COLUMN     "role" "Role" NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "date_format" VARCHAR(10) DEFAULT 'AD',
ADD COLUMN     "token_version" INTEGER NOT NULL DEFAULT 0,
DROP COLUMN "role",
ADD COLUMN     "role" "Role" DEFAULT 'EMPLOYEE';

-- CreateTable
CREATE TABLE "leave_types" (
    "id" SERIAL NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "is_paid" BOOLEAN NOT NULL DEFAULT true,
    "year_end_policy" VARCHAR(20) DEFAULT 'LAPSE',
    "max_carry_forward" INTEGER DEFAULT 0,
    "max_encash_days" INTEGER DEFAULT 0,
    "encash_min_balance" INTEGER DEFAULT 0,
    "is_deleted" BOOLEAN DEFAULT false,
    "deleted_by" INTEGER,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leave_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employee_groups" (
    "id" SERIAL NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "created_by" INTEGER,
    "is_deleted" BOOLEAN DEFAULT false,
    "deleted_by" INTEGER,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "shift_id" INTEGER,

    CONSTRAINT "employee_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employee_group_members" (
    "id" SERIAL NOT NULL,
    "group_id" INTEGER NOT NULL,
    "employee_id" INTEGER NOT NULL,
    "added_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "employee_group_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leave_balances" (
    "id" SERIAL NOT NULL,
    "employee_id" INTEGER NOT NULL,
    "leave_type_id" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "total_allocated" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "used" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "carried_forward" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leave_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public_holidays" (
    "id" SERIAL NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "date" DATE NOT NULL,
    "is_deleted" BOOLEAN DEFAULT false,
    "deleted_by" INTEGER,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "public_holidays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leave_settlements" (
    "id" SERIAL NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "employee_id" INTEGER NOT NULL,
    "leave_type_id" INTEGER NOT NULL,
    "fiscal_year" VARCHAR(20) NOT NULL,
    "total_allocated" DECIMAL(5,1) NOT NULL,
    "total_used" DECIMAL(5,1) NOT NULL,
    "remaining_balance" DECIMAL(5,1) NOT NULL,
    "action" VARCHAR(20) NOT NULL,
    "encash_days" DECIMAL(5,1) DEFAULT 0,
    "carry_forward_days" DECIMAL(5,1) DEFAULT 0,
    "lapsed_days" DECIMAL(5,1) DEFAULT 0,
    "encash_amount" DECIMAL(12,2) DEFAULT 0,
    "encash_rate_per_day" DECIMAL(12,2) DEFAULT 0,
    "payroll_run_id" INTEGER,
    "is_deleted" BOOLEAN DEFAULT false,
    "deleted_by" INTEGER,
    "deleted_at" TIMESTAMP(6),
    "status" VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    "submitted_by" INTEGER,
    "approved_by" INTEGER,
    "submitted_at" TIMESTAMP(6),
    "processed_at" TIMESTAMP(6),
    "admin_note" TEXT,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leave_settlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance" (
    "id" SERIAL NOT NULL,
    "employee_id" INTEGER NOT NULL,
    "clock_in" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clock_out" TIMESTAMP(6),
    "date" DATE NOT NULL DEFAULT CURRENT_DATE,
    "hours_worked" DECIMAL(5,2),
    "auto_clocked_out" BOOLEAN DEFAULT false,

    CONSTRAINT "attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shifts" (
    "id" SERIAL NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "start_time" VARCHAR(10) NOT NULL,
    "end_time" VARCHAR(10) NOT NULL,
    "is_deleted" BOOLEAN DEFAULT false,
    "deleted_by" INTEGER,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "employee_group_members_group_id_employee_id_key" ON "employee_group_members"("group_id", "employee_id");

-- CreateIndex
CREATE UNIQUE INDEX "leave_balances_employee_id_leave_type_id_year_key" ON "leave_balances"("employee_id", "leave_type_id", "year");

-- CreateIndex
CREATE UNIQUE INDEX "leave_settlements_employee_id_leave_type_id_fiscal_year_key" ON "leave_settlements"("employee_id", "leave_type_id", "fiscal_year");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_employee_id_date_key" ON "attendance"("employee_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "payroll_runs_tenant_id_month_year_key" ON "payroll_runs"("tenant_id", "month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "payslips_payroll_run_id_employee_id_key" ON "payslips"("payroll_run_id", "employee_id");

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_types" ADD CONSTRAINT "leave_types_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_groups" ADD CONSTRAINT "employee_groups_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_groups" ADD CONSTRAINT "employee_groups_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_groups" ADD CONSTRAINT "employee_groups_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_group_members" ADD CONSTRAINT "employee_group_members_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "employee_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_group_members" ADD CONSTRAINT "employee_group_members_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_balances" ADD CONSTRAINT "leave_balances_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_balances" ADD CONSTRAINT "leave_balances_leave_type_id_fkey" FOREIGN KEY ("leave_type_id") REFERENCES "leave_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_holidays" ADD CONSTRAINT "public_holidays_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_settlements" ADD CONSTRAINT "leave_settlements_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_settlements" ADD CONSTRAINT "leave_settlements_leave_type_id_fkey" FOREIGN KEY ("leave_type_id") REFERENCES "leave_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_settlements" ADD CONSTRAINT "leave_settlements_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_settlements" ADD CONSTRAINT "leave_settlements_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_settlements" ADD CONSTRAINT "leave_settlements_payroll_run_id_fkey" FOREIGN KEY ("payroll_run_id") REFERENCES "payroll_runs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_leave_type_id_fkey" FOREIGN KEY ("leave_type_id") REFERENCES "leave_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_handover_to_employee_id_fkey" FOREIGN KEY ("handover_to_employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_dept_head_id_fkey" FOREIGN KEY ("dept_head_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_hr_reviewer_id_fkey" FOREIGN KEY ("hr_reviewer_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
