const prisma = require("../lib/prisma");

const superAdminModel = {
  countTenants: async () => {
    return await prisma.tenants.count();
  },

  countEmployees: async () => {
    return await prisma.employees.count();
  },

  countActiveEmployees: async () => {
    return await prisma.employees.count({
      where: { is_active: true },
    });
  },

  countPayrollRuns: async () => {
    return await prisma.payroll_runs.count();
  },

  findTenants: async () => {
    return await prisma.users.findMany({
      where: {
        role: {
          in: ['ADMIN'],
        },
      },
      select: {
        id: true,
        tenant_id: true,
        name: true,
        email: true,
        role: true,
        is_active: true,
        created_at: true,
        tenant: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        created_at: "desc",
      },
    });
  },

  findEmployees: async () => {
    return await prisma.employees.findMany({
      orderBy: {
        id: "desc",
      },
      include: {
        users: {
          select: {
            name: true,
            email: true,
            role: true,
            is_active: true,
          },
        },
        tenant: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  },

  updateUserStatus: async (id, is_active) => {
    return await prisma.users.update({
      where: { id: Number(id) },
      data: { is_active },
    });
  },

  findTenantBreakdown: async () => {
    return await prisma.tenants.findMany({
      include: {
        employees: {
          select: {
            is_active: true,
            basic_salary: true,
          },
        },
      },
    });
  },
};

module.exports = superAdminModel;
