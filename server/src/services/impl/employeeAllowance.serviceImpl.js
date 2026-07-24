const employeeAllowanceModel = require('../../models/employeeAllowanceModel');
const employeeModel = require('../../models/employeeModel');
const allowanceTypeModel = require('../../models/allowanceTypeModel');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const BadRequestError = require('../../exceptions/BadRequestError');

class EmployeeAllowanceService {
  async list(employeeId, tenantId) {
    const employee = await employeeModel.findById(employeeId);
    if (!employee) throw new NotFoundError('Employee not found');
    if (employee.tenant_id !== Number(tenantId)) {
      throw new ForbiddenError('Access denied: employee does not belong to this tenant');
    }
    return await employeeAllowanceModel.list(employeeId);
  }

  async create(employeeId, tenantId, data) {
    const employee = await employeeModel.findById(employeeId);
    if (!employee) throw new NotFoundError('Employee not found');
    if (employee.tenant_id !== Number(tenantId)) {
      throw new ForbiddenError('Access denied: employee does not belong to this tenant');
    }

    const allowanceType = await allowanceTypeModel.findById(data.allowance_type_id, tenantId);
    if (!allowanceType) throw new NotFoundError('Allowance type not found');
    if (!allowanceType.is_active) {
      throw new BadRequestError('Cannot assign an inactive allowance type');
    }

const list = await employeeAllowanceModel.list(employeeId);
    const existing = list.find(item => item.allowance_type_id === Number(data.allowance_type_id));
    if (existing) {
      throw new BadRequestError('This allowance type is already assigned to the employee');
    }

    return await employeeAllowanceModel.create(employeeId, data);
  }

  async update(id, employeeId, tenantId, data) {
    const employee = await employeeModel.findById(employeeId);
    if (!employee) throw new NotFoundError('Employee not found');
    if (employee.tenant_id !== Number(tenantId)) {
      throw new ForbiddenError('Access denied: employee does not belong to this tenant');
    }

    const existing = await employeeAllowanceModel.findById(id, employeeId);
    if (!existing) throw new NotFoundError('Employee allowance assignment not found');

    return await employeeAllowanceModel.update(id, employeeId, data);
  }

  async delete(id, employeeId, tenantId) {
    const employee = await employeeModel.findById(employeeId);
    if (!employee) throw new NotFoundError('Employee not found');
    if (employee.tenant_id !== Number(tenantId)) {
      throw new ForbiddenError('Access denied: employee does not belong to this tenant');
    }

    const existing = await employeeAllowanceModel.findById(id, employeeId);
    if (!existing) throw new NotFoundError('Employee allowance assignment not found');

    await employeeAllowanceModel.delete(id, employeeId);
    return { message: 'Employee allowance deleted successfully' };
  }
}

module.exports = new EmployeeAllowanceService();
