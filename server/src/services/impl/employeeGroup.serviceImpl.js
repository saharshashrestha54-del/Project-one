const employeeGroupModel = require('../../models/employeeGroupModel');
const logger = require('../../utils/logger');
const BadRequestError = require('../../exceptions/BadRequestError');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const EmployeeGroupService = require('../employeeGroup.service');

class EmployeeGroupServiceImpl extends EmployeeGroupService {

  async verifyGroupAccess(groupId, userId, role, tenantId) {
    const group = await employeeGroupModel.findGroupById(groupId);
    if (!group || group.tenant_id !== Number(tenantId)) {
      throw new NotFoundError('Group not found');
    }

    const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(userId, role);

    if (scope.scope === 'DEPARTMENT') {
      if (!group.created_by) {
        throw new ForbiddenError('You do not have permission to access this group');
      }
      const prisma = require('../../lib/prisma');
      const creatorBranchRole = await prisma.user_branch_roles.findFirst({
        where: { user_id: group.created_by }
      });
      if (!creatorBranchRole || creatorBranchRole.branch_id !== scope.branchId || creatorBranchRole.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to access groups outside your department');
      }
    } else if (scope.scope === 'BRANCH') {
      if (group.created_by) {
        const prisma = require('../../lib/prisma');
        const creatorBranchRole = await prisma.user_branch_roles.findFirst({
          where: { user_id: group.created_by }
        });
        if (creatorBranchRole && creatorBranchRole.branch_id !== scope.branchId) {
          throw new ForbiddenError('You do not have permission to access groups from other branches');
        }
      }
    }
    return group;
  }

  async listGroups(tenantId, userId, role) {
    let groups = await employeeGroupModel.listGroups(tenantId);

    const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(userId, role);

    if (scope.scope === 'BRANCH' || scope.scope === 'DEPARTMENT') {
      const branchId = scope.branchId;
      const prisma = require('../../lib/prisma');

const creatorIds = [...new Set(groups.map(g => g.created_by).filter(Boolean))];
      const creatorBranchRoles = await prisma.user_branch_roles.findMany({
        where: { user_id: { in: creatorIds } }
      });

const creatorBranchMap = {};
      const creatorDeptMap = {};
      for (const roleRecord of creatorBranchRoles) {
        creatorBranchMap[roleRecord.user_id] = roleRecord.branch_id;
        creatorDeptMap[roleRecord.user_id] = roleRecord.department_id;
      }

groups = groups.filter(group => {
        if (!group.created_by) return scope.scope === 'BRANCH'; 
        const creatorBranchId = creatorBranchMap[group.created_by];
        if (!creatorBranchId) return scope.scope === 'BRANCH'; 
        
        if (scope.scope === 'DEPARTMENT') {
          const creatorDeptId = creatorDeptMap[group.created_by];
          return creatorBranchId === branchId && creatorDeptId === scope.departmentId;
        }
        return creatorBranchId === branchId; 
      });
    }

    return groups;
  }

  async createGroup(tenantId, data, createdBy) {
    const { name, description } = data;
    if (!name || !name.trim()) {
      throw new BadRequestError('Group name is required');
    }
    return employeeGroupModel.createGroup(tenantId, { name, description }, createdBy);
  }

  async updateGroup(id, data, tenantId, userId, role) {
    await this.verifyGroupAccess(id, userId, role, tenantId);
    return employeeGroupModel.updateGroup(id, data);
  }

  async deleteGroup(id, tenantId, userId, role) {
    await this.verifyGroupAccess(id, userId, role, tenantId);
    logger.info(`Employee group ${id} deleted by user ${userId}`);
    return employeeGroupModel.deleteGroup(id, userId);
  }

  async addGroupMembers(id, employeeIds, tenantId, userId, role) {
    const group = await this.verifyGroupAccess(id, userId, role, tenantId);
    if (!employeeIds || !Array.isArray(employeeIds)) {
      throw new BadRequestError('employee_ids array is required');
    }

    const prisma = require('../../lib/prisma');
    const count = await prisma.employees.count({
      where: {
        id: { in: employeeIds.map(Number) },
        tenant_id: Number(tenantId)
      }
    });

    if (count !== employeeIds.length) {
      throw new ForbiddenError('One or more employees do not belong to your organization');
    }

    for (const empId of employeeIds) {
      const exists = group.members.some(m => m.employee_id === Number(empId));
      if (!exists) {
        await employeeGroupModel.addGroupMember(group.id, empId);
        if (group.shift_id) {
          await prisma.employees.update({
            where: { id: Number(empId) },
            data: { shift_id: group.shift_id }
          });
        }
      }
    }

    return employeeGroupModel.findGroupById(id);
  }

  async removeGroupMember(id, employeeId, tenantId, userId, role) {
    const group = await this.verifyGroupAccess(id, userId, role, tenantId);
    return employeeGroupModel.removeGroupMember(group.id, employeeId);
  }

  async assignShiftToGroup(groupId, shiftId, tenantId, userId, role, confirmOverwrite) {
    const prisma = require('../../lib/prisma');
    const group = await employeeGroupModel.findGroupById(groupId);
    if (!group || group.tenant_id !== Number(tenantId)) {
      throw new NotFoundError('Group not found');
    }

    if (shiftId) {
      const shift = await prisma.shifts.findFirst({
        where: { id: Number(shiftId), tenant_id: Number(tenantId) }
      });
      if (!shift) {
        throw new NotFoundError('Shift not found');
      }
    }

    const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(userId, role);

    if (scope.scope === 'DEPARTMENT') {
      if (!group.created_by) {
        throw new ForbiddenError('You do not have permission to access this group');
      }
      const creatorBranchRole = await prisma.user_branch_roles.findFirst({
        where: { user_id: group.created_by }
      });
      if (!creatorBranchRole || creatorBranchRole.branch_id !== scope.branchId || creatorBranchRole.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to access groups outside your department');
      }
    } else if (scope.scope === 'BRANCH') {
      if (group.created_by) {
        const creatorBranchRole = await prisma.user_branch_roles.findFirst({
          where: { user_id: group.created_by }
        });
        if (creatorBranchRole && creatorBranchRole.branch_id !== scope.branchId) {
          throw new ForbiddenError('You do not have permission to access groups from other branches');
        }
      }
    }

    const members = await employeeGroupModel.getGroupMembers(groupId);
    let allowedIds = [];

    if (members && members.length > 0) {
      let allowedMembers = members.map(m => m.employee).filter(Boolean);
      if (scope.scope === 'BRANCH') {
        allowedMembers = allowedMembers.filter(emp => emp.branch_id === scope.branchId);
      } else if (scope.scope === 'DEPARTMENT') {
        allowedMembers = allowedMembers.filter(emp => emp.branch_id === scope.branchId && emp.department_id === scope.departmentId);
      }

      allowedIds = allowedMembers.map(emp => emp.id);
      if (allowedIds.length === 0) {
        throw new ForbiddenError('You do not have permission to assign shifts to any members in this group');
      }
    }

    const targetShiftId = shiftId ? Number(shiftId) : null;

    if (allowedIds.length > 0 && !confirmOverwrite) {
      const conflictEmployees = await prisma.employees.findMany({
        where: {
          id: { in: allowedIds },
          shift_id: {
            not: null,
            ...(targetShiftId !== null ? { not: targetShiftId } : {})
          }
        },
        include: {
          users: { select: { name: true } }
        }
      });

      if (conflictEmployees.length > 0) {
        return {
          warning: true,
          count: conflictEmployees.length,
          names: conflictEmployees.map(emp => emp.users?.name || `Employee #${emp.id}`).slice(0, 5),
          message: `There are ${conflictEmployees.length} employees in this group who already have different active shifts. Assigning this shift will overwrite their existing shifts. Do you want to proceed?`
        };
      }
    }

    if (allowedIds.length > 0) {
      await prisma.employees.updateMany({
        where: {
          id: { in: allowedIds },
          tenant_id: Number(tenantId)
        },
        data: {
          shift_id: targetShiftId
        }
      });
    }

    await prisma.employee_groups.update({
      where: {
        id: Number(groupId)
      },
      data: {
        shift_id: targetShiftId
      }
    });

    logger.info(`Assigned shift ${shiftId} to ${allowedIds.length} members of group ${group.name} by user ${userId}`);
    return { warning: false, count: allowedIds.length };
  }

}

module.exports = new EmployeeGroupServiceImpl();
