

class EmployeeService {
  async createEmployee(input) { throw new Error('Not implemented'); }
  async listEmployees(tenantId, filters = {}) { throw new Error('Not implemented'); }
  async updateEmployee(id, input, requestingTenantId, requestingUserId, requestingUserRole) { throw new Error('Not implemented'); }
  async terminateEmployee(id, reason, terminationDate, requestingTenantId, requestingUserId, requestingUserRole) { throw new Error('Not implemented'); }
  async getMyEmployeeProfile(userId) { throw new Error('Not implemented'); }
  async updateMyEmployeeProfile(userId, input) { throw new Error('Not implemented'); }
  async listActiveEmployees(tenantId, filters = {}) { throw new Error('Not implemented'); }
  async getTenantStructure(tenantId) { throw new Error('Not implemented'); }
  async getTodayBirthdays(userId, tenantId, userRole = 'EMPLOYEE') { throw new Error('Not implemented'); }
  async getEmployeeByUserId(userId) { throw new Error('Not implemented'); }
  async getEmployeeById(id, requestingTenantId) { throw new Error('Not implemented'); }
  async getSalaryHistory(employeeId, requestingTenantId) { throw new Error('Not implemented'); }
}

module.exports = EmployeeService;