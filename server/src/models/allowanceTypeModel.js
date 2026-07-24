const prisma = require('../lib/prisma');

const allowanceTypeModel = {

create: async (tenantId, data) => {
    return await prisma.allowance_types.create({
      data: {
        tenant_id: Number(tenantId),
        name: data.name,
        description: data.description || null,
        is_taxable: data.is_taxable !== undefined ? Boolean(data.is_taxable) : true,
        is_percentage: data.is_percentage !== undefined ? Boolean(data.is_percentage) : false,
        is_active: true,
      }
    });
  },

list: async (tenantId) => {
    return await prisma.allowance_types.findMany({
      where: { tenant_id: Number(tenantId), is_deleted: false },
      orderBy: { created_at: 'desc' }
    });
  },

findById: async (id, tenantId) => {
    return await prisma.allowance_types.findFirst({
      where: {
        id: Number(id),
        tenant_id: Number(tenantId),
        is_deleted: false
      }
    });
  },

update: async (id, tenantId, data) => {
    return await prisma.allowance_types.updateMany({
      where: { id: Number(id), tenant_id: Number(tenantId), is_deleted: false },
      data: {
        ...(data.name !== undefined       && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.is_taxable !== undefined  && { is_taxable: Boolean(data.is_taxable) }),
        ...(data.is_percentage !== undefined && { is_percentage: Boolean(data.is_percentage) }),
        ...(data.is_active !== undefined   && { is_active: Boolean(data.is_active) }),
        updated_at: new Date()
      }
    });
  },

softDelete: async (id, tenantId, userId) => {
    return await prisma.allowance_types.updateMany({
      where: { id: Number(id), tenant_id: Number(tenantId), is_deleted: false },
      data: {
        is_deleted: true,
        deleted_by: userId,
        deleted_at: new Date()
      }
    });
  }
};

module.exports = allowanceTypeModel;
