

class SalaryService {
  async createSalaryPayment(input, requestingUserId, requestingUserRole) { throw new Error('Not implemented'); }
  async listSalaryPayments(tenantId, filters) { throw new Error('Not implemented'); }
  async updateSalaryPayment(id, input, requestingUserId, requestingUserRole) { throw new Error('Not implemented'); }
  async setSalaryStatus(id, status, requestingUserId, requestingUserRole) { throw new Error('Not implemented'); }
  async listMySalaryPayments(userId) { throw new Error('Not implemented'); }
}

module.exports = SalaryService;