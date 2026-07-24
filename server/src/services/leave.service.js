

class LeaveService {
  
  async listTypes(tenantId) { throw new Error('Not implemented'); }
  async createType(tenantId, data) { throw new Error('Not implemented'); }
  async deleteType(id, tenantId) { throw new Error('Not implemented'); }

async listGroups(tenantId) { throw new Error('Not implemented'); }
  async createGroup(tenantId, data, createdBy) { throw new Error('Not implemented'); }
  async updateGroup(id, data, tenantId) { throw new Error('Not implemented'); }
  async deleteGroup(id, tenantId) { throw new Error('Not implemented'); }
  async addGroupMembers(groupId, employeeIds, tenantId) { throw new Error('Not implemented'); }
  async removeGroupMember(groupId, employeeId, tenantId) { throw new Error('Not implemented'); }

async getAllBalances(tenantId, year, requestingUserId, requestingUserRole) { throw new Error('Not implemented'); }
  async getMyBalance(userId, year) { throw new Error('Not implemented'); }
  async allocateToEmployee(tenantId, data) { throw new Error('Not implemented'); }
  async allocateToGroup(tenantId, data, userId, userRole) { throw new Error('Not implemented'); }

async listHolidays(tenantId, year) { throw new Error('Not implemented'); }
  async createHoliday(tenantId, data) { throw new Error('Not implemented'); }
  async deleteHoliday(id, tenantId) { throw new Error('Not implemented'); }

async applyLeave(userId, input) { throw new Error('Not implemented'); }
  async listMyLeaves(userId) { throw new Error('Not implemented'); }
  async cancelLeave(leaveId, userId, role) { throw new Error('Not implemented'); }
  async listPendingForReviewer(userId, role, tenantId) { throw new Error('Not implemented'); }
  async listAllLeaves(tenantId, requestingUserId, requestingUserRole) { throw new Error('Not implemented'); }
  async deptHeadReview(leaveId, action, note, reviewerUserId, tenantId) { throw new Error('Not implemented'); }
  async hrReview(leaveId, action, note, reviewerUserId, tenantId) { throw new Error('Not implemented'); }
  async grantInstantEmployeeLeave(adminUserId, tenantId, data) { throw new Error('Not implemented'); }
  async grantInstantGroupLeave(adminUserId, tenantId, data, userRole) { throw new Error('Not implemented'); }
  async isEmployeeOnLeave(employeeId, dateStr) { throw new Error('Not implemented'); }
}

module.exports = LeaveService;