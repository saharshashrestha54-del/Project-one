const prisma = require('../lib/prisma');

const employeeGroupModel = {
  listGroups: async (tenantId) => {
    return prisma.employee_groups.findMany({
      where: { tenant_id: Number(tenantId), is_deleted: false },
      include: {
        creator: { select: { name: true, email: true } },
        shift: true,
        members: {
          include: {
            employee: {
              include: {
                users: { select: { name: true, email: true } },
                department: true
              }
            }
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });
  },

  createGroup: async (tenantId, { name, description }, createdBy) => {
    return prisma.employee_groups.create({
      data: {
        tenant_id: Number(tenantId),
        name,
        description,
        created_by: createdBy ? Number(createdBy) : null
      },
      include: {
        members: true
      }
    });
  },

  updateGroup: async (id, { name, description }) => {
    return prisma.employee_groups.update({
      where: { id: Number(id) },
      data: { name, description }
    });
  },

  deleteGroup: async (id, userId) => {
    return prisma.employee_groups.update({
      where: { id: Number(id) },
      data: {
        is_deleted: true,
        deleted_by: userId,
        deleted_at: new Date()
      }
    });
  },

  addGroupMember: async (groupId, employeeId) => {
    return prisma.employee_group_members.create({
      data: { group_id: Number(groupId), employee_id: Number(employeeId) }
    });
  },

  removeGroupMember: async (groupId, employeeId) => {
    return prisma.employee_group_members.deleteMany({
      where: { group_id: Number(groupId), employee_id: Number(employeeId) }
    });
  },

  getGroupMembers: async (groupId) => {
    return prisma.employee_group_members.findMany({
      where: { group_id: Number(groupId) },
      include: {
        employee: {
          include: {
            users: { select: { name: true, email: true } },
            department: true
          }
        }
      }
    });
  },

  findGroupById: async (id) => {
    return prisma.employee_groups.findUnique({
      where: { id: Number(id) },
      include: {
        creator: { select: { name: true, email: true } },
        shift: true,
        members: {
          include: {
            employee: {
              include: {
                users: { select: { name: true, email: true } },
                department: true
              }
            }
          }
        }
      }
    });
  }
};

module.exports = employeeGroupModel;
