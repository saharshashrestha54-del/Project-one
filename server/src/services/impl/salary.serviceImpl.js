const employeeModel = require('../../models/employeeModel');
const salaryModel = require('../../models/salaryModel');
const BadRequestError = require('../../exceptions/BadRequestError');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const { assertTenantOwnership } = require('../../utils/tenantGuard');
const { add, subtract, toNumber } = require('../../utils/decimalCalc');

const SalaryService = require('../salary.service');

class SalaryServiceImpl extends SalaryService {
  async createSalaryPayment(input, requestingUserId = null, requestingUserRole = null, requestingTenantId = null) {
    const { employee_id, month, year, amount, tax_amount, deductions_amount, notes } = input;
    const amt = toNumber(add(0, Number(amount)));
    const tax = tax_amount !== undefined ? toNumber(add(0, Number(tax_amount))) : 0;
    const ded = deductions_amount !== undefined ? toNumber(add(0, Number(deductions_amount))) : 0;
    const net_amount = toNumber(subtract(amt, add(tax, ded)));

    const employee = await employeeModel.findById(employee_id);
    
    assertTenantOwnership(employee, requestingTenantId, {
      role: requestingUserRole, entity: 'employee', action: 'manage salaries for'
    });

if (requestingUserId && requestingUserRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);
      if (scope.scope === 'BRANCH' && employee.branch_id !== scope.branchId) {
        throw new ForbiddenError('You do not have permission to manage salaries for employees outside your branch');
      }
      if (scope.scope === 'DEPARTMENT' && employee.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to manage salaries for employees outside your department');
      }
    }

    try {
      return await salaryModel.create({
        employee_id,
        month,
        year,
        amount: amt,
        tax_amount: tax,
        deductions_amount: ded,
        net_amount,
        notes
      });
    } catch (error) {
      if (error?.code === '23505' || error?.code === 'P2002') {
        throw new BadRequestError('Salary payment for this employee/month/year already exists');
      }
      throw error;
    }
  }

  async listSalaryPayments(tenantId, filters = {}) {
    return await salaryModel.list(tenantId, filters);
  }

  async updateSalaryPayment(id, input, requestingUserId = null, requestingUserRole = null, requestingTenantId = null) {
    const current = await salaryModel.findById(id);
    if (!current) throw new NotFoundError('Payment not found');

    const employee = await employeeModel.findById(current.employee_id);
    
    if (employee && requestingTenantId && employee.tenant_id !== Number(requestingTenantId)) {
      throw new ForbiddenError('You do not have permission to modify this salary payment');
    }
    if (employee && requestingUserId && requestingUserRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);
      if (scope.scope === 'BRANCH' && employee.branch_id !== scope.branchId) {
        throw new ForbiddenError('You do not have permission to modify salary payments for employees outside your branch');
      }
      if (scope.scope === 'DEPARTMENT' && employee.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to modify salary payments for employees outside your department');
      }
    }

    const updateData = { ...input };
    if (input.month !== undefined) updateData.month = Number(input.month);
    if (input.year !== undefined) updateData.year = Number(input.year);
    if (input.amount !== undefined) updateData.amount = Number(input.amount);
    if (input.tax_amount !== undefined) updateData.tax_amount = Number(input.tax_amount);
    if (input.deductions_amount !== undefined) updateData.deductions_amount = Number(input.deductions_amount);

    if (
      updateData.amount !== undefined ||
      updateData.tax_amount !== undefined ||
      updateData.deductions_amount !== undefined
    ) {
      const amt = updateData.amount !== undefined ? toNumber(add(0, updateData.amount)) : toNumber(add(0, Number(current.amount)));
      const tax = updateData.tax_amount !== undefined ? toNumber(add(0, updateData.tax_amount)) : toNumber(add(0, Number(current.tax_amount || 0)));
      const ded = updateData.deductions_amount !== undefined ? toNumber(add(0, updateData.deductions_amount)) : toNumber(add(0, Number(current.deductions_amount || 0)));
      updateData.net_amount = toNumber(subtract(amt, add(tax, ded)));
    }

    const payment = await salaryModel.update(id, updateData);
    if (!payment) throw new NotFoundError('Payment not found');
    return payment;
  }

  async setSalaryStatus(id, status, requestingUserId = null, requestingUserRole = null, requestingTenantId = null) {
    const current = await salaryModel.findById(id);
    if (!current) throw new NotFoundError('Payment not found');

    const employee = await employeeModel.findById(current.employee_id);
    
    if (employee && requestingTenantId && employee.tenant_id !== Number(requestingTenantId)) {
      throw new ForbiddenError('You do not have permission to modify this salary payment');
    }
    if (employee && requestingUserId && requestingUserRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);
      if (scope.scope === 'BRANCH' && employee.branch_id !== scope.branchId) {
        throw new ForbiddenError('You do not have permission to set salary status for employees outside your branch');
      }
      if (scope.scope === 'DEPARTMENT' && employee.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to set salary status for employees outside your department');
      }
    }

    const payment = await salaryModel.setStatus(id, status);
    if (!payment) throw new NotFoundError('Payment not found');
    return payment;
  }

  async listMySalaryPayments(userId) {
    const employee = await employeeModel.findByUserId(userId);
    if (!employee) throw new NotFoundError('Employee profile not found');
    return await salaryModel.listByEmployee(employee.id);
  }
}

module.exports = new SalaryServiceImpl();