const shiftModel = require('../../models/shiftModel');
const ShiftService = require('../shift.service');

class ShiftServiceImpl extends ShiftService {
  async createShift(tenantId, data) {
    return await shiftModel.create(tenantId, data);
  }

  async listShifts(tenantId, userId = null, userRole = null) {
    let shifts = await shiftModel.list(tenantId);

if (userId && userRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(userId, userRole);

      if (scope.scope === 'DEPARTMENT' && scope.departmentId) {
        const employeeModel = require('../../models/employeeModel');
        const deptEmployeesResult = await employeeModel.list(tenantId, { departmentId: scope.departmentId, limit: 999999 });
        const deptEmployees = deptEmployeesResult.data || [];

shifts = shifts.map(shift => {
          const deptEmployeeCount = deptEmployees.filter(
            emp => emp.shift_id === shift.id
          ).length;

          return {
            ...shift,
            _count: {
              employees: deptEmployeeCount
            }
          };
        });
      }
    }

    return shifts;
  }

  async getShiftById(id, tenantId) {
    return await shiftModel.findById(id, tenantId);
  }

  async updateShift(id, tenantId, data) {
    return await shiftModel.update(id, tenantId, data);
  }

  async deleteShift(id, tenantId, userId) {
    return await shiftModel.delete(id, tenantId, userId);
  }
}

module.exports = new ShiftServiceImpl();
