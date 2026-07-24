const prisma = require('../lib/prisma');

const settlementInclude = {
  employee: {
    include: {
      users: { select: { name: true } },
      department: { select: { name: true } },
      branch: { select: { name: true } }
    }
  },
  leave_type: { select: { id: true, name: true, is_paid: true, paid_type: true } },
  submitter: { select: { id: true, name: true } },
  approver: { select: { id: true, name: true } }
};

const leaveSettlementModel = {

  create: async (data, tx = prisma) => {
    return tx.leave_settlements.create({
      data,
      include: settlementInclude
    });
  },

  upsert: async (employeeId, leaveTypeId, fiscalYear, month = 'YEARLY', data, tx = prisma) => {
    return tx.leave_settlements.upsert({
      where: {
        employee_id_leave_type_id_fiscal_year_month: {
          employee_id: Number(employeeId),
          leave_type_id: Number(leaveTypeId),
          fiscal_year: fiscalYear,
          month: month
        }
      },
      update: { ...data, updated_at: new Date() },
      create: {
        employee_id: Number(employeeId),
        leave_type_id: Number(leaveTypeId),
        fiscal_year: fiscalYear,
        month: month,
        ...data
      },
      include: settlementInclude
    });
  },

  findByTenant: async (tenantId, filters = {}) => {
    const where = { tenant_id: Number(tenantId) };
    if (filters.fiscal_year) {
      if (Array.isArray(filters.fiscal_year)) {
        where.fiscal_year = { in: filters.fiscal_year };
      } else {
        where.fiscal_year = filters.fiscal_year;
      }
    }
    if (filters.month) where.month = filters.month;
    if (filters.status) where.status = filters.status;
    if (filters.action) where.action = filters.action;
    if (filters.employee_id) where.employee_id = Number(filters.employee_id);
    if (filters.branchId) {
      where.employee = { branch_id: Number(filters.branchId) };
    }

    return prisma.leave_settlements.findMany({
      where,
      include: settlementInclude,
      orderBy: [{ created_at: 'desc' }]
    });
  },

  findById: async (id) => {
    return prisma.leave_settlements.findUnique({
      where: { id: Number(id) },
      include: settlementInclude
    });
  },

  update: async (id, data) => {
    return prisma.leave_settlements.update({
      where: { id: Number(id) },
      data: { ...data, updated_at: new Date() },
      include: settlementInclude
    });
  },

  deleteByFiscalYear: async (tenantId, fiscalYear, month = null, statusFilter = 'DRAFT') => {
    const where = {
      tenant_id: Number(tenantId),
      fiscal_year: fiscalYear,
      status: statusFilter
    };
    if (month) where.month = month;
    return prisma.leave_settlements.deleteMany({
      where
    });
  },

  deleteById: async (id) => {
    return prisma.leave_settlements.delete({
      where: { id: Number(id) }
    });
  },

  softDelete: async (id, userId) => {
    return prisma.leave_settlements.update({
      where: { id: Number(id) },
      data: {
        is_deleted: true,
        deleted_by: userId,
        deleted_at: new Date()
      }
    });
  }
};

module.exports = leaveSettlementModel;
