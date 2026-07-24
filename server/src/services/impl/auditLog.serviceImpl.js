const prisma = require("../../lib/prisma");
const AuditLogService = require("../auditLog.service");
const { getUserScope } = require('../../utils/authScope');

class AuditLogServiceImpl extends AuditLogService {
  async logAction(userId, action, entity, entityId = null, metadata = {}) {
    try {
      await prisma.audit_logs.create({
        data: {
          action,
          entity,
          entity_id: entityId,
          performed_by: userId,
          metadata,
        },
      });
    } catch (err) {
      const logger = require('../../utils/logger');
      logger.error('Failed to write audit log', { 
        error: err.message, 
        stack: err.stack,
        userId,
        action,
        entity,
        entityId
      });
      throw new Error(`Failed to log audit action: ${err.message}`);
    }
  }

  async enrichLogsWithEmployeeNames(logs) {
    const employeeIds = new Set();
    logs.forEach(log => {
      if (log.metadata && typeof log.metadata === 'object') {
        const empId = log.metadata.employeeId;
        if (empId) {
          employeeIds.add(Number(empId));
        }
      }
    });

    if (employeeIds.size === 0) {
      return logs;
    }

    const employees = await prisma.employees.findMany({
      where: {
        id: {
          in: Array.from(employeeIds)
        }
      },
      select: {
        id: true,
        users: {
          select: {
            name: true
          }
        }
      }
    });

    const employeeMap = {};
    employees.forEach(emp => {
      if (emp.users?.name) {
        employeeMap[emp.id] = emp.users.name;
      }
    });

    logs.forEach(log => {
      if (log.metadata && typeof log.metadata === 'object') {
        const empId = log.metadata.employeeId;
        if (empId && employeeMap[empId]) {
          log.metadata.employeeName = employeeMap[empId];
        }
      }
    });

    return logs;
  }

  async getLogs(limit = 100, offset = 0) {
    const logs = await prisma.audit_logs.findMany({
      take: limit,
      skip: offset,
      orderBy: {
        created_at: "desc",
      },
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            user_branch_roles: {
              select: {
                role: true
              }
            }
          },
        },
      },
    });
    return await this.enrichLogsWithEmployeeNames(logs);
  }

  async getLogsForUser(userId, role, tenantId, limit = 100, offset = 0) {
    const userScope = await getUserScope(userId, role);

    const baseWhere = tenantId ? {
      users: {
        tenant_id: tenantId
      }
    } : {};

    let logs = await prisma.audit_logs.findMany({
      where: baseWhere,
      orderBy: {
        created_at: "desc",
      },
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            user_branch_roles: {
              select: {
                role: true
              }
            },
            employees: {
              select: {
                branch_id: true,
                department_id: true
              }
            }
          },
        },
      },
    });

    if (userScope.scope === 'BRANCH') {
      const branchId = userScope.branchId;
      logs = logs.filter(log => {
        
        const performerBranch = log.users?.employees?.branch_id;
        if (performerBranch === branchId) return true;

if (log.metadata && typeof log.metadata === 'object') {
          if (Number(log.metadata.branchId) === Number(branchId)) return true;
        }
        return false;
      });
    } else if (userScope.scope === 'DEPARTMENT') {
      const branchId = userScope.branchId;
      const departmentId = userScope.departmentId;
      logs = logs.filter(log => {
        
        const performerDept = log.users?.employees?.department_id;
        const performerBranch = log.users?.employees?.branch_id;
        if (performerBranch === branchId && performerDept === departmentId) return true;

if (log.metadata && typeof log.metadata === 'object') {
          if (Number(log.metadata.branchId) === Number(branchId) && Number(log.metadata.departmentId) === Number(departmentId)) return true;
        }
        return false;
      });
    } else if (userScope.scope === 'EMPLOYEE') {
      logs = logs.filter(log => {
        if (log.performed_by === userId) return true;
        if (log.metadata && typeof log.metadata === 'object') {
          if (log.metadata.employeeId === userId) return true;
        }
        return false;
      });
    }

    const slicedLogs = logs.slice(Number(offset), Number(offset) + Number(limit));
    return await this.enrichLogsWithEmployeeNames(slicedLogs);
  }
}

module.exports = new AuditLogServiceImpl();