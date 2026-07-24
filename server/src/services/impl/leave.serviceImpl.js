const { leaveModel, countWorkingDays } = require('../../models/leaveModel');
const employeeGroupModel = require('../../models/employeeGroupModel');
const employeeModel = require('../../models/employeeModel');
const systemSettingsModel = require('../../models/systemSettingsModel');
const { getEmployeeWorkDays } = require('../../utils/workDaysHelper');
const BadRequestError = require('../../exceptions/BadRequestError');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const logger = require('../../utils/logger');
const prisma = require('../../lib/prisma');

const LeaveService = require('../leave.service');

class LeaveServiceImpl extends LeaveService {

async listTypes(tenantId) {
    return leaveModel.listTypes(tenantId);
  }

  async createType(tenantId, data) {
    return leaveModel.createType(tenantId, data);
  }

  async deleteType(id, tenantId, userId) {
    const type = await leaveModel.findTypeById(id);
    if (!type || type.is_deleted) throw new NotFoundError('Leave type not found');
    if (type.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');
    logger.info(`Leave type ${id} deleted by user ${userId}`);
    return leaveModel.deleteType(id, userId);
  }

  async updateLeaveTypePolicy(id, tenantId, data) {
    const { year_end_policy, allow_encashment, max_carry_forward, max_encash_days, encash_min_balance } = data;

    const leaveType = await leaveModel.findTypeById(id);
    if (!leaveType) throw new NotFoundError('Leave type not found');
    if (leaveType.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');

    const updated = await prisma.leave_types.update({
      where: { id: Number(id) },
      data: {
        year_end_policy,
        allow_encashment: allow_encashment !== undefined ? Boolean(allow_encashment) : (year_end_policy === 'ENCASH' || (max_encash_days || 0) > 0),
        max_carry_forward: max_carry_forward ?? 0,
        max_encash_days: max_encash_days ?? 0,
        encash_min_balance: encash_min_balance ?? 0
      }
    });

    logger.info(`Leave type ${id} policy updated to ${year_end_policy}, allow_encashment=${updated.allow_encashment}`);
    return updated;
  }

async verifyGroupAccess(groupId, userId, role, tenantId) {
    const group = await employeeGroupModel.findGroupById(groupId);
    if (!group || group.is_deleted) throw new NotFoundError('Group not found');
    if (group.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');

    const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(userId, role);

    if (scope.scope === 'DEPARTMENT') {
      if (!group.created_by) {
        throw new ForbiddenError('Only administrators are allowed to modify global groups');
      }
      const creatorRole = await prisma.user_branch_roles.findFirst({
        where: { user_id: group.created_by }
      });
      if (!creatorRole || creatorRole.branch_id !== scope.branchId || creatorRole.department_id !== scope.departmentId) {
        throw new ForbiddenError('You do not have permission to access groups from other departments');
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
    const work_days = await systemSettingsModel.getSetting(`group_${group.id}_work_days`) || null;
    group.work_days = work_days;
    return group;
  }

  async listGroups(tenantId, requestingUserId = null, requestingUserRole = null) {
    let groups = await employeeGroupModel.listGroups(tenantId);

    if (requestingUserId && requestingUserRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);

      if (scope.scope === 'BRANCH' || scope.scope === 'DEPARTMENT') {
        const branchId = scope.branchId;
        const departmentId = scope.departmentId;

const creatorIds = [...new Set(groups.map(g => g.created_by).filter(Boolean))];
        const creatorRoles = await prisma.user_branch_roles.findMany({
          where: { user_id: { in: creatorIds } }
        });

const creatorRoleMap = {};
        for (const r of creatorRoles) {
          creatorRoleMap[r.user_id] = { branchId: r.branch_id, departmentId: r.department_id };
        }

groups = groups.filter(group => {
          if (!group.created_by) return true; 
          const creatorRole = creatorRoleMap[group.created_by];
          if (!creatorRole) return true; 

          if (scope.scope === 'DEPARTMENT') {
            return creatorRole.branchId === branchId && creatorRole.departmentId === departmentId;
          } else {
            return creatorRole.branchId === branchId;
          }
        });
      }
    }

    const enrichedGroups = [];
    for (const group of groups) {
      const work_days = await systemSettingsModel.getSetting(`group_${group.id}_work_days`) || null;
      enrichedGroups.push({ ...group, work_days });
    }
    return enrichedGroups;
  }

  async createGroup(tenantId, data, createdBy) {
    const { work_days, ...groupData } = data;
    const group = await employeeGroupModel.createGroup(tenantId, groupData, createdBy);
    if (work_days) {
      await systemSettingsModel.setSetting(`group_${group.id}_work_days`, work_days);
    }
    return { ...group, work_days: work_days || null };
  }

  async updateGroup(id, data, tenantId, requestingUserId, requestingUserRole) {
    const { work_days, ...groupData } = data;
    await this.verifyGroupAccess(id, requestingUserId, requestingUserRole, tenantId);
    const group = await employeeGroupModel.updateGroup(id, groupData);
    if (work_days) {
      await systemSettingsModel.setSetting(`group_${id}_work_days`, work_days);
    }
    return { ...group, work_days: work_days || null };
  }

  async deleteGroup(id, tenantId, requestingUserId, requestingUserRole) {
    await this.verifyGroupAccess(id, requestingUserId, requestingUserRole, tenantId);
    logger.info(`Employee group ${id} deleted by user ${requestingUserId}`);
    return employeeGroupModel.deleteGroup(id, requestingUserId);
  }

  async addGroupMembers(groupId, employeeIds, tenantId, requestingUserId, requestingUserRole) {
    await this.verifyGroupAccess(groupId, requestingUserId, requestingUserRole, tenantId);

    const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(requestingUserId, requestingUserRole);

    if (scope.scope === 'DEPARTMENT') {
      const invalidEmployees = await prisma.employees.findMany({
        where: {
          id: { in: employeeIds.map(Number) },
          OR: [
            { branch_id: { not: scope.branchId } },
            { department_id: { not: scope.departmentId } }
          ]
        }
      });
      if (invalidEmployees.length > 0) {
        throw new ForbiddenError('You can only add employees from your own department to groups');
      }
    } else if (scope.scope === 'BRANCH') {
      const invalidEmployees = await prisma.employees.findMany({
        where: {
          id: { in: employeeIds.map(Number) },
          branch_id: { not: scope.branchId }
        }
      });
      if (invalidEmployees.length > 0) {
        throw new ForbiddenError('You can only add employees from your own branch to groups');
      }
    }

    const results = [];
    for (const empId of employeeIds) {
      try {
        const m = await employeeGroupModel.addGroupMember(groupId, empId);
        results.push(m);
      } catch (e) {
        
        if (!e.message?.includes('Unique')) throw e;
      }
    }
    return results;
  }

  async removeGroupMember(groupId, employeeId, tenantId, requestingUserId, requestingUserRole) {
    await this.verifyGroupAccess(groupId, requestingUserId, requestingUserRole, tenantId);
    return employeeGroupModel.removeGroupMember(groupId, employeeId);
  }

async getAllBalances(tenantId, year, requestingUserId = null, requestingUserRole = null) {
    const y = year || new Date().getFullYear();
    let branchId = null;
    if (requestingUserId && requestingUserRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);
      if (scope.scope === 'BRANCH') {
        branchId = scope.branchId;
      } else if (scope.scope === 'DEPARTMENT') {
        
        throw new ForbiddenError('You do not have permission to view all leave balances');
      }
    }
    return leaveModel.getAllBalances(tenantId, y, branchId);
  }

  async getMyBalance(userId, year) {
    const employee = await employeeModel.findByUserId(userId);
    if (!employee) throw new NotFoundError('Employee profile not found');
    const y = year || new Date().getFullYear();
    return leaveModel.getBalanceForEmployee(employee.id, y);
  }

  async allocateToEmployee(tenantId, { employee_id, leave_type_id, year, total_allocated }) {
    
    const emp = await employeeModel.findById(employee_id);
    if (!emp) throw new NotFoundError('Employee not found');
    if (emp.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');

    return leaveModel.upsertBalance(employee_id, leave_type_id, year, total_allocated);
  }

  async allocateToGroup(tenantId, { group_id, leave_type_id, year, total_allocated }, userId = null, userRole = null) {
    const group = await employeeGroupModel.findGroupById(group_id);
    if (!group) throw new NotFoundError('Group not found');
    if (group.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');

    const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(userId, userRole);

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

    const members = await employeeGroupModel.getGroupMembers(group_id);
    let allowedMembers = members;
    if (scope.scope === 'BRANCH') {
      allowedMembers = members.filter(m => m.employee && m.employee.branch_id === scope.branchId);
    } else if (scope.scope === 'DEPARTMENT') {
      allowedMembers = members.filter(m => m.employee && m.employee.branch_id === scope.branchId && m.employee.department_id === scope.departmentId);
    }

    const results = await prisma.$transaction(async (tx) => {
      const balanceRecords = [];
      for (const m of allowedMembers) {
        const bal = await leaveModel.upsertBalance(
          m.employee_id, leave_type_id, year, total_allocated, tx
        );
        balanceRecords.push(bal);
      }
      return balanceRecords;
    });

    logger.info(
      `Bulk leave allocation by user ${userId}: group "${group.name}" (${allowedMembers.length} members), ` +
      `type ${leave_type_id}, year ${year}, days ${total_allocated}`
    );
    return { allocated: results.length, members: results };
  }

async listHolidays(tenantId, year) {
    return leaveModel.listHolidays(tenantId, year);
  }

  async createHoliday(tenantId, data) {
    return leaveModel.createHoliday(tenantId, data);
  }

  async deleteHoliday(id, tenantId, userId) {
    const holiday = await leaveModel.findHolidayById(id);
    if (!holiday || holiday.is_deleted) throw new NotFoundError('Public holiday not found');
    if (holiday.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');
    logger.info(`Public holiday ${id} deleted by user ${userId}`);
    return leaveModel.deleteHoliday(id, userId);
  }

async applyLeave(userId, input) {
    const { start_date, end_date, reason, leave_type_id, handover_to_employee_id, handover_notes, duration_type, half_day_period } = input;

    const durationType = duration_type || 'FULL_DAY';
    if (!['FULL_DAY', 'HALF_DAY'].includes(durationType)) {
      throw new BadRequestError('duration_type must be FULL_DAY or HALF_DAY');
    }

    let halfDayPeriod = null;
    if (durationType === 'HALF_DAY') {
      halfDayPeriod = half_day_period || 'FIRST_HALF';
      if (!['FIRST_HALF', 'SECOND_HALF'].includes(halfDayPeriod)) {
        throw new BadRequestError('half_day_period must be FIRST_HALF or SECOND_HALF');
      }
    }

    if (durationType === 'HALF_DAY' && start_date !== end_date) {
      throw new BadRequestError('Half-day leave must be for a single day (start_date and end_date must be the same)');
    }

    if (new Date(start_date) > new Date(end_date)) {
      throw new BadRequestError('start_date must be before or equal to end_date');
    }

    const employee = await employeeModel.findByUserId(userId);
    if (!employee) throw new NotFoundError('Employee profile not found');
    if (employee.is_active === false) throw new ForbiddenError('Terminated employees cannot apply for leave');

    if (handover_to_employee_id) {
      const handoverEmp = await employeeModel.findById(handover_to_employee_id);
      if (!handoverEmp || handoverEmp.tenant_id !== employee.tenant_id) {
        throw new ForbiddenError('Selected handover employee does not belong to your organization');
      }
    }

const tenantId = employee.tenant_id;
    const workDays = await getEmployeeWorkDays(employee.id, tenantId);
    const holidays = await leaveModel.getHolidaysInRange(tenantId, start_date, end_date);
    const holidayDates = holidays.map(h => h.date);

    let days_requested;
    if (durationType === 'HALF_DAY') {
      
      const fullDays = countWorkingDays(start_date, end_date, workDays, holidayDates);
      if (fullDays === 0) {
        throw new BadRequestError('Selected date is not a working day (weekend or public holiday)');
      }
      days_requested = 0.5;
    } else {
      days_requested = countWorkingDays(start_date, end_date, workDays, holidayDates);
      if (days_requested === 0) {
        throw new BadRequestError('Selected date range contains no working days (all days are weekends or public holidays)');
      }
    }

let is_extra = false;
    if (leave_type_id) {
      const year = new Date(start_date).getFullYear();
      const balances = await leaveModel.getBalanceForEmployee(employee.id, year);
      const balance = balances.find(b => b.leave_type_id === Number(leave_type_id));
      if (balance) {
        const remaining = Number(balance.total_allocated) - Number(balance.used);
        if (days_requested > remaining) is_extra = true;
      } else {
        
        is_extra = true;
      }
    }

    const leave = await leaveModel.create({
      employee_id: employee.id,
      leave_type_id: leave_type_id || null,
      start_date,
      end_date,
      duration_type: durationType,
      half_day_period: halfDayPeriod,
      days_requested,
      reason,
      is_extra,
      handover_to_employee_id: handover_to_employee_id || null,
      handover_notes: handover_notes || null
    });

    logger.info(
      `Employee ${employee.id} applied for ${durationType} leave: ${days_requested} days ` +
      `(${start_date} – ${end_date}), extra=${is_extra}`
    );
    return leave;
  }

  async listMyLeaves(userId, page = 1, limit = 10) {
    const employee = await employeeModel.findByUserId(userId);
    if (!employee) throw new NotFoundError('Employee profile not found');

    const pageNum = Math.max(1, parseInt(page) || 1);
    const pageSize = Math.max(1, Math.min(100, parseInt(limit) || 10));
    const skip = (pageNum - 1) * pageSize;

const { rows, total } = await leaveModel.listByEmployeePaginated(employee.id, skip, pageSize);
    const totalPages = Math.ceil(total / pageSize);

    return {
      data: rows,
      pagination: {
        page: pageNum,
        limit: pageSize,
        total,
        totalPages
      }
    };
  }

  async cancelLeave(leaveId, userId, role, tenantId = null) {
    const leave = await leaveModel.findById(leaveId);
    if (!leave) throw new NotFoundError('Leave request not found');

if (tenantId && leave.employee?.tenant_id !== Number(tenantId)) {
      throw new ForbiddenError('You do not have permission to modify this leave request');
    }

    const isHR = role === 'HR';
    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(role);

    if (leave.status === 'PENDING') {
      
      if (!isAdmin && !isHR) {
        const employee = await employeeModel.findByUserId(userId);
        if (!employee || leave.employee_id !== employee.id) {
          throw new ForbiddenError('You can only cancel your own leave requests');
        }
      }
      return leaveModel.cancel(leaveId);
    } else if (leave.status === 'APPROVED') {
      if (!isHR && !isAdmin) {
        const employee = await employeeModel.findByUserId(userId);
        if (employee && leave.employee_id === employee.id) {
          return prisma.leave_requests.update({
            where: { id: Number(leaveId) },
            data: { status: 'CANCELLATION_PENDING' },
            include: {
              employee: {
                include: {
                  users: { select: { name: true, email: true } },
                  department: { select: { id: true, name: true } },
                  branch: { select: { id: true, name: true } }
                }
              },
              leave_type: true,
              handover_employee: { include: { users: { select: { name: true } } } },
              dept_head: { select: { id: true, name: true } },
              hr_reviewer: { select: { id: true, name: true } }
            }
          });
        }
        throw new ForbiddenError('Only HR, Admins, or the leave owner can cancel/request cancellation of an approved leave');
      }

      return prisma.$transaction(async (tx) => {
        const updated = await tx.leave_requests.update({
          where: { id: Number(leaveId) },
          data: {
            status: 'CANCELLED',
            cancelled_at: new Date(),
            hr_reviewer_id: Number(userId),
            hr_reviewed_at: new Date(),
            hr_note: 'Cancelled by HR/Admin'
          },
          include: {
            employee: {
              include: {
                users: { select: { name: true, email: true } },
                department: { select: { id: true, name: true } },
                branch: { select: { id: true, name: true } }
              }
            },
            leave_type: true,
            handover_employee: { include: { users: { select: { name: true } } } },
            dept_head: { select: { id: true, name: true } },
            hr_reviewer: { select: { id: true, name: true } }
          }
        });

        if (leave.leave_type_id) {
          const year = new Date(leave.start_date).getFullYear();

await tx.$executeRawUnsafe(
            `SELECT * FROM "leave_balances" WHERE employee_id = $1 AND leave_type_id = $2 AND year = $3 FOR UPDATE`,
            Number(leave.employee_id), Number(leave.leave_type_id), Number(year)
          );

          const restoreAmount = await calculateRestoreAmount(leave);

          if (restoreAmount > 0) {
            await leaveModel.restoreBalance(
              leave.employee_id, leave.leave_type_id, year, restoreAmount, tx
            );
            logger.info(
              `Balance restored: employee ${leave.employee_id}, ${restoreAmount} days (original deduction), ` +
              `type ${leave.leave_type_id}, year ${year}`
            );
          }
        }

        logger.info(`HR/Admin ${userId} cancelled approved leave ${leaveId}`);
        return updated;
      });
    } else {
      throw new BadRequestError('Only pending or approved leave requests can be cancelled');
    }
  }

async listPendingForReviewer(userId, role, tenantId) {
    if (role === 'DEPARTMENT_HEAD') {
      
      const roleRecord = await prisma.user_branch_roles.findFirst({
        where: { user_id: Number(userId), role: 'DEPARTMENT_HEAD' }
      });
      if (!roleRecord?.department_id) return [];
      return leaveModel.listPendingForDeptHead(roleRecord.department_id, tenantId);
    }

    if (role === 'HR') {
      const roleRecord = await prisma.user_branch_roles.findFirst({
        where: { user_id: Number(userId), role: 'HR' }
      });
      if (!roleRecord?.branch_id) return [];
      return leaveModel.listPendingForHR(tenantId, roleRecord.branch_id);
    }

    if (['ADMIN', 'SUPER_ADMIN'].includes(role)) {
      
      return prisma.leave_requests.findMany({
        where: {
          status: { in: ['PENDING', 'DEPT_APPROVED', 'CANCELLATION_PENDING', 'CANCELLATION_DEPT_APPROVED'] },
          employee: { tenant_id: Number(tenantId) }
        },
        include: {
          employee: {
            include: {
              users: { select: { name: true, email: true } },
              department: { select: { id: true, name: true } },
              branch: { select: { id: true, name: true } }
            }
          },
          leave_type: true,
          handover_employee: { include: { users: { select: { name: true } } } },
          dept_head: { select: { id: true, name: true } },
          hr_reviewer: { select: { id: true, name: true } }
        },
        orderBy: { applied_at: 'asc' }
      });
    }

    return [];
  }

  async listAllLeaves(tenantId, requestingUserId = null, requestingUserRole = null) {
    let branchId = null;
    if (requestingUserId && requestingUserRole) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(requestingUserId, requestingUserRole);
      if (scope.scope === 'BRANCH') {
        branchId = scope.branchId;
      }
    }
    return leaveModel.listAllForTenant(tenantId, branchId);
  }

async deptHeadReview(leaveId, action, note, reviewerUserId, tenantId) {
    const leave = await leaveModel.findById(leaveId);
    if (!leave) throw new NotFoundError('Leave request not found');

if (tenantId && leave.employee?.tenant_id !== Number(tenantId)) {
      throw new ForbiddenError('You do not have permission to review this leave request');
    }

    if (!['PENDING', 'CANCELLATION_PENDING'].includes(leave.status)) {
      throw new BadRequestError(`Cannot review: leave is currently "${leave.status}"`);
    }

const reviewer = await prisma.users.findUnique({
      where: { id: Number(reviewerUserId) },
      select: { role: true }
    });
    const isAdmin = reviewer && ['ADMIN', 'SUPER_ADMIN'].includes(reviewer.role);

    if (!isAdmin) {
      const roleRecord = await prisma.user_branch_roles.findFirst({
        where: { user_id: Number(reviewerUserId), role: 'DEPARTMENT_HEAD' }
      });
      if (!roleRecord || roleRecord.department_id !== leave.employee.department?.id) {
        throw new ForbiddenError('You can only review leave requests from your own department');
      }
    }

    let deptHeadStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';
    let overallStatus;

    if (leave.status === 'PENDING') {
      overallStatus = action === 'approve' ? 'DEPT_APPROVED' : 'REJECTED';
    } else { 
      overallStatus = action === 'approve' ? 'CANCELLATION_DEPT_APPROVED' : 'APPROVED';
    }

    const updated = await leaveModel.updateDeptHeadReview(leaveId, deptHeadStatus, overallStatus, reviewerUserId, note);
    logger.info(`Reviewer ${reviewerUserId} (${reviewer?.role || 'unknown'}) ${action}d leave ${leaveId} (overall status: ${overallStatus})`);
    return updated;
  }

async hrReview(leaveId, action, note, reviewerUserId, tenantId) {
    const leave = await leaveModel.findById(leaveId);
    if (!leave) throw new NotFoundError('Leave request not found');

if (tenantId && leave.employee?.tenant_id !== Number(tenantId)) {
      throw new ForbiddenError('You do not have permission to review this leave request');
    }

    if (!['DEPT_APPROVED', 'CANCELLATION_DEPT_APPROVED'].includes(leave.status)) {
      throw new BadRequestError(
        `Cannot finalise: leave must be dept-approved first (current status: "${leave.status}")`
      );
    }

const reviewer = await prisma.users.findUnique({
      where: { id: Number(reviewerUserId) },
      select: { role: true }
    });
    const isAdmin = reviewer && ['ADMIN', 'SUPER_ADMIN'].includes(reviewer.role);

    if (!isAdmin) {
      const roleRecord = await prisma.user_branch_roles.findFirst({
        where: { user_id: Number(reviewerUserId), role: 'HR' }
      });
      if (!roleRecord || !roleRecord.branch_id || roleRecord.branch_id !== leave.employee.branch_id) {
        throw new ForbiddenError('You can only review leave requests from your own branch');
      }
    }

    let hrStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';
    let overallStatus;

    if (leave.status === 'DEPT_APPROVED') {
      overallStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';
    } else { 
      overallStatus = action === 'approve' ? 'CANCELLED' : 'APPROVED';
    }

    return prisma.$transaction(async (tx) => {
      let finalNote = note || null;
      let deductAmount = 0;
      const year = new Date(leave.start_date).getFullYear();

      if (leave.status === 'DEPT_APPROVED' && action === 'approve' && leave.leave_type_id) {
        
        await tx.$executeRawUnsafe(
          `SELECT * FROM "leave_balances" WHERE employee_id = $1 AND leave_type_id = $2 AND year = $3 FOR UPDATE`,
          Number(leave.employee_id), Number(leave.leave_type_id), Number(year)
        );

        const balances = await tx.leave_balances.findMany({
          where: { employee_id: Number(leave.employee_id), year: Number(year) }
        });
        const balance = balances.find(b => b.leave_type_id === Number(leave.leave_type_id));
        if (balance) {
          const remaining = Math.max(0, Number(balance.total_allocated) - Number(balance.used));
          deductAmount = Math.min(Number(leave.days_requested), remaining);
        }
        if (deductAmount > 0) {
          finalNote = note ? `${note} [deducted:${deductAmount}]` : `[deducted:${deductAmount}]`;
        }
      }

      const updated = await leaveModel.updateHRReview(leaveId, hrStatus, overallStatus, reviewerUserId, finalNote, tx);

if (leave.status === 'DEPT_APPROVED' && overallStatus === 'APPROVED' && deductAmount > 0 && leave.leave_type_id) {
        await leaveModel.deductBalance(
          leave.employee_id, leave.leave_type_id, year, deductAmount, tx
        );
        logger.info(
          `Balance deducted: employee ${leave.employee_id}, ${deductAmount} days (requested ${leave.days_requested}), ` +
          `type ${leave.leave_type_id}, year ${year}`
        );
      }

if (leave.status === 'CANCELLATION_DEPT_APPROVED' && overallStatus === 'CANCELLED' && leave.leave_type_id) {
        const restoreAmount = await calculateRestoreAmount(leave);

        if (restoreAmount > 0) {
          await leaveModel.restoreBalance(
            leave.employee_id, leave.leave_type_id, year, restoreAmount, tx
          );
          logger.info(
            `Balance restored: employee ${leave.employee_id}, ${restoreAmount} days (original deduction), ` +
            `type ${leave.leave_type_id}, year ${year}`
          );
        }
      }

      logger.info(`HR ${reviewerUserId} ${action}d leave ${leaveId} (final overall status: ${overallStatus})`);
      return updated;
    });
  }

  async grantInstantEmployeeLeave(adminUserId, tenantId, data) {
    const { employee_id, start_date, end_date, leave_type_id, reason, duration_type, half_day_period } = data;

    const durationType = duration_type || 'FULL_DAY';
    if (!['FULL_DAY', 'HALF_DAY'].includes(durationType)) {
      throw new BadRequestError('duration_type must be FULL_DAY or HALF_DAY');
    }

    let halfDayPeriod = null;
    if (durationType === 'HALF_DAY') {
      halfDayPeriod = half_day_period || 'FIRST_HALF';
      if (!['FIRST_HALF', 'SECOND_HALF'].includes(halfDayPeriod)) {
        throw new BadRequestError('half_day_period must be FIRST_HALF or SECOND_HALF');
      }
      if (start_date !== end_date) {
        throw new BadRequestError('Half-day leave must be for a single day (start_date and end_date must be the same)');
      }
    }

    if (new Date(start_date) > new Date(end_date)) {
      throw new BadRequestError('start_date must be before or equal to end_date');
    }

    const emp = await employeeModel.findById(employee_id);
    if (!emp) throw new NotFoundError('Employee profile not found');
    if (emp.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');
    if (emp.is_active === false) throw new ForbiddenError('Terminated employees cannot be granted leave');

const reviewer = await prisma.users.findUnique({
      where: { id: Number(adminUserId) },
      select: { role: true }
    });
    const isGlobal = reviewer && ['ADMIN', 'SUPER_ADMIN', 'HR'].includes(reviewer.role);

    if (!isGlobal) {
      const roles = await prisma.user_branch_roles.findMany({
        where: { user_id: Number(adminUserId) }
      });
      const isDH = roles.some(r => r.role === 'DEPARTMENT_HEAD' && r.department_id === emp.department_id);
      if (!isDH) {
        throw new ForbiddenError('You can only grant leaves to employees in your department');
      }
    }

const workDays = await getEmployeeWorkDays(emp.id, tenantId);
    const holidays = await leaveModel.getHolidaysInRange(tenantId, start_date, end_date);
    const holidayDates = holidays.map(h => h.date);

    let days_requested;
    if (durationType === 'HALF_DAY') {
      const fullDays = countWorkingDays(start_date, end_date, workDays, holidayDates);
      if (fullDays === 0) {
        throw new BadRequestError('Selected date is not a working day (weekend or public holiday)');
      }
      days_requested = 0.5;
    } else {
      days_requested = countWorkingDays(start_date, end_date, workDays, holidayDates);
      if (days_requested === 0) {
        throw new BadRequestError('Selected date range contains no working days (weekends or public holidays)');
      }
    }

let is_extra = false;
    const year = new Date(start_date).getFullYear();
    const balances = await leaveModel.getBalanceForEmployee(emp.id, year);
    const balance = balances.find(b => b.leave_type_id === Number(leave_type_id));
    let remaining = 0;
    if (balance) {
      remaining = Math.max(0, balance.total_allocated - balance.used);
      if (days_requested > remaining) is_extra = true;
    } else {
      is_extra = true;
    }

const leave = await prisma.$transaction(async (tx) => {
      return this._writeInstantLeave(tx, adminUserId, emp, {
        start_date, end_date, leave_type_id, reason,
        days_requested, is_extra, remaining, balance, year,
        duration_type: durationType,
        half_day_period: halfDayPeriod
      });
    });

    logger.info(`Admin ${adminUserId} granted instant leave to employee ${emp.id} for ${days_requested} days`);
    return leave;
  }

async _writeInstantLeave(tx, adminUserId, emp, ctx) {
    const { start_date, end_date, leave_type_id, reason,
      days_requested, is_extra, remaining, balance, year,
      duration_type, half_day_period } = ctx;

    const created = await tx.leave_requests.create({
      data: {
        employee_id: emp.id,
        leave_type_id: Number(leave_type_id),
        start_date: new Date(start_date),
        end_date: new Date(end_date),
        days_requested,
        reason,
        is_extra,
        duration_type: duration_type || 'FULL_DAY',
        half_day_period: half_day_period || null,
        dept_head_status: 'APPROVED',
        dept_head_id: Number(adminUserId),
        dept_head_reviewed_at: new Date(),
        dept_head_note: 'Granted instantly by admin',
        hr_status: 'APPROVED',
        hr_reviewer_id: Number(adminUserId),
        hr_reviewed_at: new Date(),
        hr_note: 'Granted instantly by admin',
        status: 'APPROVED',
        applied_at: new Date()
      },
      include: {
        employee: {
          include: {
            users: { select: { name: true, email: true } },
            department: { select: { id: true, name: true } },
            branch: { select: { id: true, name: true } }
          }
        },
        leave_type: true
      }
    });

const deductAmount = Math.min(days_requested, remaining);
    if (deductAmount > 0 && balance) {
      await leaveModel.deductBalance(emp.id, leave_type_id, year, deductAmount, tx);
    }

    return created;
  }

  async grantInstantGroupLeave(adminUserId, tenantId, data, userRole = 'EMPLOYEE') {
    const { group_id, start_date, end_date, leave_type_id, reason, duration_type, half_day_period } = data;

    const durationType = duration_type || 'FULL_DAY';
    if (!['FULL_DAY', 'HALF_DAY'].includes(durationType)) {
      throw new BadRequestError('duration_type must be FULL_DAY or HALF_DAY');
    }

    let halfDayPeriod = null;
    if (durationType === 'HALF_DAY') {
      halfDayPeriod = half_day_period || 'FIRST_HALF';
      if (!['FIRST_HALF', 'SECOND_HALF'].includes(halfDayPeriod)) {
        throw new BadRequestError('half_day_period must be FIRST_HALF or SECOND_HALF');
      }
      if (start_date !== end_date) {
        throw new BadRequestError('Half-day leave must be for a single day (start_date and end_date must be the same)');
      }
    }

    const group = await employeeGroupModel.findGroupById(group_id);
    if (!group) throw new NotFoundError('Leave group not found');
    if (group.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');

    const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(adminUserId, userRole);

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

    const members = await employeeGroupModel.getGroupMembers(group_id);
    let allowedMembers = members;
    if (scope.scope === 'BRANCH') {
      allowedMembers = members.filter(m => m.employee && m.employee.branch_id === scope.branchId);
    } else if (scope.scope === 'DEPARTMENT') {
      allowedMembers = members.filter(m => m.employee && m.employee.branch_id === scope.branchId && m.employee.department_id === scope.departmentId);
    }

    if (allowedMembers.length === 0) {
      throw new BadRequestError('Selected group has no members matching your scope');
    }

const groupWorkDays = await systemSettingsModel.getSetting(`group_${group_id}_work_days`);
    const workDays = groupWorkDays || await systemSettingsModel.getSetting(`${tenantId}_work_days`) || [0, 1, 2, 3, 4, 5];
    const holidays = await leaveModel.getHolidaysInRange(tenantId, start_date, end_date);
    const holidayDates = holidays.map(h => h.date);

    let days_requested;
    if (durationType === 'HALF_DAY') {
      const fullDays = countWorkingDays(start_date, end_date, workDays, holidayDates);
      if (fullDays === 0) {
        throw new BadRequestError('Selected date is not a working day (weekend or public holiday)');
      }
      days_requested = 0.5;
    } else {
      days_requested = countWorkingDays(start_date, end_date, workDays, holidayDates);
      if (days_requested === 0) {
        throw new BadRequestError('Selected date range contains no working days (weekends or public holidays)');
      }
    }

    const year = new Date(start_date).getFullYear();

const employeeIds = allowedMembers.map(m => m.employee_id);
    const allBalances = await prisma.leave_balances.findMany({
      where: {
        employee_id: { in: employeeIds.map(Number) },
        leave_type_id: Number(leave_type_id),
        year: Number(year)
      }
    });
    const balanceMap = Object.fromEntries(allBalances.map(b => [b.employee_id, b]));

const results = await prisma.$transaction(async (tx) => {
      const leaves = [];
      for (const m of allowedMembers) {
        const emp = m.employee;
        if (!emp || emp.is_active === false) continue;

        const balance = balanceMap[m.employee_id] || null;
        const remaining = balance ? Math.max(0, Number(balance.total_allocated) - Number(balance.used)) : 0;
        const is_extra = !balance || days_requested > remaining;

        const leave = await this._writeInstantLeave(tx, adminUserId, emp, {
          start_date, end_date, leave_type_id, reason,
          days_requested, is_extra, remaining, balance, year,
          duration_type: durationType,
          half_day_period: halfDayPeriod
        });
        leaves.push(leave);
      }
      return leaves;
    });

    logger.info(`Admin ${adminUserId} granted instant group leave to ${results.length}/${allowedMembers.length} members of group "${group.name}"`);
    return { success: true, count: results.length, leaves: results };
  }

  async isEmployeeOnLeave(employeeId, dateStr) {
    return await leaveModel.isOnLeaveToday(employeeId, dateStr);
  }
}

async function calculateRestoreAmount(leave) {
  if (!leave.leave_type_id) return 0;

  const tenantId = leave.employee.tenant_id;
  const workDays = await getEmployeeWorkDays(leave.employee_id, tenantId);
  const holidays = await leaveModel.getHolidaysInRange(tenantId, leave.start_date, leave.end_date);
  const holidayDates = holidays.map(h => h.date);

  const getTodayStr = (timezone = 'Asia/Kathmandu') => {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date());
  };
  const toTzDateString = (date, timezone = 'Asia/Kathmandu') => {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(date));
  };

  const todayStr = getTodayStr();
  const startStr = toTzDateString(leave.start_date);
  const endStr = toTzDateString(leave.end_date);

  const match = leave.hr_note?.match(/\[deducted:([\d.]+)\]/);
  const deductedAmount = match ? Number(match[1]) : (leave.is_extra ? 0 : Number(leave.days_requested));

  if (todayStr < startStr) {
    return deductedAmount;
  } else if (todayStr > endStr) {
    return deductedAmount;
  } else {
    
    if (Number(leave.days_requested) === 0.5) {
      return deductedAmount;
    }
    const remainingDays = countWorkingDays(todayStr, endStr, workDays, holidayDates);
    const takenDays = Math.max(0, Number(leave.days_requested) - remainingDays);
    return Math.max(0, deductedAmount - Math.min(takenDays, deductedAmount));
  }
}

module.exports = new LeaveServiceImpl();