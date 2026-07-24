const { z } = require("zod");

const updateSettingsDto = z.object({
  tds_rate: z.union([z.number(), z.string()]).transform((val) => Number(val)),
  cit_rate: z.union([z.number(), z.string()]).transform((val) => Number(val)),
  ssf_employee_rate: z.union([z.number(), z.string()]).transform((val) => Number(val)),
  ssf_employer_rate: z.union([z.number(), z.string()]).transform((val) => Number(val)),
});

const toggleTenantStatusDto = z.object({
  is_active: z.boolean({ required_error: "is_active is required" }),
});

const tenantResponseDto = (tenant) => ({
  id: tenant.id,
  tenant_id: tenant.tenant_id,
  name: tenant.name,
  email: tenant.email,
  role: tenant.role,
  is_active: tenant.is_active,
  created_at: tenant.created_at,
  organization_name: tenant.tenant?.name || "No Organization"
});

const auditLogResponseDto = (log) => ({
  id: log.id,
  action: log.action,
  entity: log.entity,
  entity_id: log.entity_id,
  metadata: log.metadata,
  created_at: log.created_at,
  user: log.users
    ? {
        id: log.users.id,
        name: log.users.name,
        email: log.users.email,
        role: log.users.role,
      }
    : null,
});

const employeeListResponseDto = (e) => ({
  id: e.id,
  user_id: e.user_id,
  tenant_id: e.tenant_id,
  branch_id: e.branch_id,
  department_id: e.department_id,
  phone: e.phone,
  position: e.position,
  basic_salary: e.basic_salary,
  bank_account: e.bank_account,
  bank_name: e.bank_name,
  join_date: e.join_date,
  personal_email: e.personal_email,
  personal_phone: e.personal_phone,
  profile_picture: e.profile_picture,
  is_active: e.is_active,
  first_name: e.first_name,
  last_name: e.last_name,
  email: e.email,
  role: e.role,
  user_is_active: e.user_is_active,
  tenant_name: e.tenant_name,
});

const analyticsResponseDto = (data) => ({
  totalTenants: data.totalTenants,
  totalEmployees: data.totalEmployees,
  activeEmployees: data.activeEmployees,
  totalPayrollRuns: data.totalPayrollRuns,
  recentLogs: (data.recentLogs || []).map(auditLogResponseDto),
  tenantBreakdown: data.tenantBreakdown || [],
  totalPlatformPayroll: data.totalPlatformPayroll || 0
});

module.exports = {
  updateSettingsDto,
  toggleTenantStatusDto,
  tenantResponseDto,
  auditLogResponseDto,
  employeeListResponseDto,
  analyticsResponseDto,
};
