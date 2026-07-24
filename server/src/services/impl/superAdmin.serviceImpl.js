const superAdminModel = require("../../models/superAdminModel");
const systemSettingsModel = require("../../models/systemSettingsModel");
const auditLogService = require("../impl/auditLog.serviceImpl");
const logger = require("../../utils/logger");
const SuperAdminService = require("../superAdmin.service");

class SuperAdminServiceImpl extends SuperAdminService {
  async getAnalytics() {
    const totalTenants = await superAdminModel.countTenants();
    const totalEmployees = await superAdminModel.countEmployees();
    const activeEmployees = await superAdminModel.countActiveEmployees();
    const totalPayrollRuns = await superAdminModel.countPayrollRuns();
    const recentLogs = await auditLogService.getLogs(5, 0);

    const tenantBreakdownRaw = await superAdminModel.findTenantBreakdown();

    const tenantBreakdown = tenantBreakdownRaw.map(t => {
      const activeEmps = t.employees.filter(e => e.is_active !== false);
      const totalPayroll = activeEmps.reduce((sum, e) => sum + Number(e.basic_salary || 0), 0);
      return {
        id: t.id,
        name: t.name,
        employeeCount: activeEmps.length,
        totalPayroll
      };
    });

    const totalPlatformPayroll = tenantBreakdown.reduce((sum, t) => sum + t.totalPayroll, 0);

    return {
      totalTenants,
      totalEmployees,
      activeEmployees,
      totalPayrollRuns,
      recentLogs,
      tenantBreakdown,
      totalPlatformPayroll
    };
  }

  async getTenants() {
    return await superAdminModel.findTenants();
  }

  async getEmployees() {
    const list = await superAdminModel.findEmployees();
    return list.map((e) => {
      const name = e.users?.name || "";
      const nameParts = name ? name.split(" ") : ["", ""]
      return {
        ...e,
        first_name: nameParts[0] || "",
        last_name: nameParts.slice(1).join(" ") || "",
        email: e.users?.email || "",
        role: e.users?.role || null,
        user_is_active: e.users?.is_active ?? null,
        tenant_name: e.tenant?.name || "Unknown Tenant",
      };
    });
  }

  async getSettings() {
    let settings = await systemSettingsModel.getSetting("tax_rates");
    if (!settings) {
      settings = { tds_rate: 15, cit_rate: 10, ssf_employee_rate: 11, ssf_employer_rate: 20 };
      await systemSettingsModel.setSetting("tax_rates", settings);
    } else {
      
      if (settings.ssf_employee_rate === undefined) settings.ssf_employee_rate = 11;
      if (settings.ssf_employer_rate === undefined) settings.ssf_employer_rate = 20;
    }
    return settings;
  }

  async updateSettings(rates, userId) {
    const { tds_rate, cit_rate, ssf_employee_rate, ssf_employer_rate } = rates;
    const value = { tds_rate, cit_rate, ssf_employee_rate, ssf_employer_rate };
    await systemSettingsModel.setSetting("tax_rates", value);
    await auditLogService.logAction(
      userId,
      "UPDATE_SYSTEM_SETTINGS",
      "system_settings",
      null,
      value
    );
    logger.info(`System settings globally updated by User ID: ${userId}`);
    return value;
  }

  async toggleTenantStatus(id, is_active, userId) {
    const updatedUser = await superAdminModel.updateUserStatus(id, is_active);
    await auditLogService.logAction(
      userId,
      "TOGGLE_USER_STATUS",
      "users",
      updatedUser.id,
      { is_active: updatedUser.is_active }
    );
    logger.info(
      `Tenant status toggled for user ${id} to ${is_active} by admin ${userId}`
    );
    return updatedUser;
  }

  async getAuditLogs(rawLimit, rawOffset) {
    const limit = Math.min(Number(rawLimit) || 100, 500);
    const offset = Number(rawOffset) || 0;
    return await auditLogService.getLogs(limit, offset);
  }
}

module.exports = new SuperAdminServiceImpl();
