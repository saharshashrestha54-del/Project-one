const prisma = require('../lib/prisma');

const employeeAllowanceModel = {
  list: async (employeeId) => {
    return await prisma.employee_allowances.findMany({
      where: { employee_id: Number(employeeId) },
      include: {
        allowance_type: true
      }
    });
  },

  findById: async (id, employeeId) => {
    return await prisma.employee_allowances.findFirst({
      where: {
        id: Number(id),
        employee_id: Number(employeeId)
      },
      include: {
        allowance_type: true
      }
    });
  },

  create: async (employeeId, data) => {
    return await prisma.employee_allowances.create({
      data: {
        employee_id: Number(employeeId),
        allowance_type_id: Number(data.allowance_type_id),
        amount: Number(data.amount),
        is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
        is_recurring: data.is_recurring !== undefined ? Boolean(data.is_recurring) : true
      },
      include: {
        allowance_type: true
      }
    });
  },

  update: async (id, employeeId, data) => {
    return await prisma.employee_allowances.update({
      where: {
        id: Number(id),
        employee_id: Number(employeeId)
      },
      data: {
        ...(data.amount !== undefined && { amount: Number(data.amount) }),
        ...(data.is_active !== undefined && { is_active: Boolean(data.is_active) }),
        ...(data.is_recurring !== undefined && { is_recurring: Boolean(data.is_recurring) }),
        updated_at: new Date()
      },
      include: {
        allowance_type: true
      }
    });
  },

  delete: async (id, employeeId) => {
    return await prisma.employee_allowances.delete({
      where: {
        id: Number(id),
        employee_id: Number(employeeId)
      }
    });
  }
};

module.exports = employeeAllowanceModel;
