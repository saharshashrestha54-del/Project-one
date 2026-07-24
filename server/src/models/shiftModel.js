const prisma = require('../lib/prisma');

const shiftModel = {
  create: async (tenantId, data) => {
    return await prisma.shifts.create({
      data: {
        tenant_id: Number(tenantId),
        name: data.name,
        start_time: data.start_time,
        end_time: data.end_time
      }
    });
  },

  list: async (tenantId) => {
    return await prisma.shifts.findMany({
      where: { tenant_id: Number(tenantId), is_deleted: false },
      include: {
        _count: {
          select: { employees: true }
        }
      },
      orderBy: { id: 'desc' }
    });
  },

  findById: async (id, tenantId) => {
    return await prisma.shifts.findFirst({
      where: {
        id: Number(id),
        tenant_id: Number(tenantId)
      }
    });
  },

  update: async (id, tenantId, data) => {
    return await prisma.shifts.updateMany({
      where: {
        id: Number(id),
        tenant_id: Number(tenantId)
      },
      data: {
        name: data.name,
        start_time: data.start_time,
        end_time: data.end_time
      }
    });
  },

  delete: async (id, tenantId, userId) => {
    
    return await prisma.shifts.update({
      where: { id: Number(id) },
      data: {
        is_deleted: true,
        deleted_by: userId,
        deleted_at: new Date()
      }
    });
  }
};

module.exports = shiftModel;
