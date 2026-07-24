-- DropForeignKey
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_performed_by_fkey";

-- DropForeignKey
ALTER TABLE "leave_settlements" DROP CONSTRAINT "leave_settlements_payroll_run_id_fkey";

-- DropIndex
DROP INDEX "idx_attendance_date";

-- DropIndex
DROP INDEX "idx_attendance_employee_date";

-- DropIndex
DROP INDEX "idx_attendance_employee_id";

-- DropIndex
DROP INDEX "idx_attendance_recent";

-- DropIndex
DROP INDEX "idx_audit_logs_performed_created";

-- DropIndex
DROP INDEX "idx_branches_tenant_id";

-- DropIndex
DROP INDEX "idx_departments_branch_id";

-- DropIndex
DROP INDEX "idx_employees_branch_active";

-- DropIndex
DROP INDEX "idx_employees_branch_id";

-- DropIndex
DROP INDEX "idx_employees_department_id";

-- DropIndex
DROP INDEX "idx_employees_is_active";

-- DropIndex
DROP INDEX "idx_employees_tenant_active";

-- DropIndex
DROP INDEX "idx_employees_tenant_branch";

-- DropIndex
DROP INDEX "idx_employees_tenant_id";

-- DropIndex
DROP INDEX "idx_leave_balances_by_year";

-- DropIndex
DROP INDEX "idx_leave_balances_lookup";

-- DropIndex
DROP INDEX "idx_leave_dept_pending";

-- DropIndex
DROP INDEX "idx_leave_hr_pending";

-- DropIndex
DROP INDEX "idx_leave_requests_end_date";

-- DropIndex
DROP INDEX "idx_leave_requests_start_date";

-- DropIndex
DROP INDEX "idx_leave_settlements_payroll_run_id";

-- DropIndex
DROP INDEX "idx_leave_types_tenant_id";

-- DropIndex
DROP INDEX "idx_payroll_period_key";

-- DropIndex
DROP INDEX "idx_payroll_runs_period";

-- DropIndex
DROP INDEX "idx_payroll_runs_status";

-- DropIndex
DROP INDEX "idx_payroll_runs_tenant_id";

-- DropIndex
DROP INDEX "idx_payroll_runs_tenant_status";

-- DropIndex
DROP INDEX "idx_payroll_tenant_period";

-- DropIndex
DROP INDEX "idx_payslips_employee_id";

-- DropIndex
DROP INDEX "idx_payslips_payroll_employee";

-- DropIndex
DROP INDEX "idx_payslips_payroll_run_id";

-- DropIndex
DROP INDEX "idx_salary_payments_lookup";

-- DropIndex
DROP INDEX "idx_user_branch_roles_branch_id";

-- DropIndex
DROP INDEX "idx_user_branch_roles_role";

-- DropIndex
DROP INDEX "idx_user_branch_roles_user_id";

-- DropIndex
DROP INDEX "idx_users_email";

-- DropIndex
DROP INDEX "idx_users_is_active";

-- DropIndex
DROP INDEX "idx_users_tenant_active";

-- DropIndex
DROP INDEX "idx_users_tenant_id";

-- CreateTable
CREATE TABLE "employee_allowances" (
    "id" SERIAL NOT NULL,
    "employee_id" INTEGER NOT NULL,
    "allowance_type_id" INTEGER NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "employee_allowances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "employee_allowances_employee_id_allowance_type_id_key" ON "employee_allowances"("employee_id", "allowance_type_id");

-- CreateIndex
CREATE INDEX "leave_balances_leave_type_id_idx" ON "leave_balances"("leave_type_id");

-- CreateIndex
CREATE INDEX "leave_settlements_employee_id_fiscal_year_idx" ON "leave_settlements"("employee_id", "fiscal_year");

-- CreateIndex
CREATE INDEX "leave_settlements_fiscal_year_idx" ON "leave_settlements"("fiscal_year");

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_performed_by_fkey" FOREIGN KEY ("performed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "leave_settlements" ADD CONSTRAINT "leave_settlements_payroll_run_id_fkey" FOREIGN KEY ("payroll_run_id") REFERENCES "payroll_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_allowances" ADD CONSTRAINT "employee_allowances_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_allowances" ADD CONSTRAINT "employee_allowances_allowance_type_id_fkey" FOREIGN KEY ("allowance_type_id") REFERENCES "allowance_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "idx_audit_logs_created_at" RENAME TO "audit_logs_created_at_idx";

-- RenameIndex
ALTER INDEX "idx_audit_logs_entity" RENAME TO "audit_logs_entity_idx";

-- RenameIndex
ALTER INDEX "idx_audit_logs_performed_by" RENAME TO "audit_logs_performed_by_idx";

-- RenameIndex
ALTER INDEX "idx_leave_balances_employee_id" RENAME TO "leave_balances_employee_id_idx";

-- RenameIndex
ALTER INDEX "idx_leave_balances_employee_year" RENAME TO "leave_balances_employee_id_year_idx";

-- RenameIndex
ALTER INDEX "idx_leave_requests_employee_id" RENAME TO "leave_requests_employee_id_idx";

-- RenameIndex
ALTER INDEX "idx_leave_requests_status" RENAME TO "leave_requests_status_idx";

-- RenameIndex
ALTER INDEX "idx_leave_settlements_employee_id" RENAME TO "leave_settlements_employee_id_idx";

-- RenameIndex
ALTER INDEX "idx_leave_settlements_status" RENAME TO "leave_settlements_status_idx";
