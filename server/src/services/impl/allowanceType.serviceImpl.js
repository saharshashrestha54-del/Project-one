const allowanceTypeModel = require('../../models/allowanceTypeModel');
const NotFoundError = require('../../exceptions/NotFoundError');
const BadRequestError = require('../../exceptions/BadRequestError');

class AllowanceTypeService {
  async list(tenantId) {
    return await allowanceTypeModel.list(tenantId);
  }

  async create(tenantId, data) {
    return await allowanceTypeModel.create(tenantId, data);
  }

  async update(id, tenantId, data) {
    const existing = await allowanceTypeModel.findById(id, tenantId);
    if (!existing) throw new NotFoundError('Allowance type not found');

    if (data.is_percentage !== undefined && data.is_percentage !== existing.is_percentage) {
      const prisma = require('../../lib/prisma');
      const count = await prisma.employee_allowances.count({
        where: { allowance_type_id: Number(id) }
      });
      if (count > 0) {
        throw new BadRequestError('Cannot change the calculation metric (Fixed/Percentage) of an allowance type that has active employee assignments. Please remove or adjust the employee assignments first, or create a new allowance category.');
      }
    }

    await allowanceTypeModel.update(id, tenantId, data);
    return await allowanceTypeModel.findById(id, tenantId);
  }

  async softDelete(id, tenantId, userId) {
    const existing = await allowanceTypeModel.findById(id, tenantId);
    if (!existing) throw new NotFoundError('Allowance type not found');
    await allowanceTypeModel.softDelete(id, tenantId, userId);
    return { message: 'Allowance type deleted successfully' };
  }
}

module.exports = new AllowanceTypeService();
