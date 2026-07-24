

class AttendanceService {
  
  async getTodayStatus(userId, tenantId) { throw new Error('Not implemented'); }
  
  async clockIn(userId, tenantId) { throw new Error('Not implemented'); }
  async clockOut(userId, tenantId) { throw new Error('Not implemented'); }
  async updateSettings(tenantId, clockinStartTime, clockoutThresholdTime) { throw new Error('Not implemented'); }
  async getAdminTodayOverview(tenantId) { throw new Error('Not implemented'); }
  async getAttendanceHistory(userId, userRole, tenantId, targetEmployeeId, startDate, endDate, page, limit) { throw new Error('Not implemented'); }
  async manualAttendance(tenantId, body) { throw new Error('Not implemented'); }
  async getAdminMatrix(tenantId, startDate, endDate) { throw new Error('Not implemented'); }
  async getAttendanceSummary(tenantId, filters, adminUserId, adminUserRole) { throw new Error('Not implemented'); }
}

module.exports = AttendanceService;
