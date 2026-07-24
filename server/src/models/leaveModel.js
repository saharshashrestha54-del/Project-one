const prisma = require('../lib/prisma');

const toTzDateString = (date, timezone = 'Asia/Kathmandu') => {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(date));
};

function countWorkingDays(startDate, endDate, workDays = [0, 1, 2, 3, 4, 5], holidayDates = []) {
  const holidaySet = new Set(holidayDates.map(d => toTzDateString(d)));
  let count = 0;
  const cur = new Date(startDate);
  const end = new Date(endDate);
  cur.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  while (cur <= end) {
    const dayOfWeek = cur.getDay();
    const dateStr = toTzDateString(cur);
    if (workDays.includes(dayOfWeek) && !holidaySet.has(dateStr)) {
      count++;
    }
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

const leaveModel = {

listTypes: async (tenantId) => {
    return prisma.leave_types.findMany({
      where: { tenant_id: Number(tenantId) },
      orderBy: { name: 'asc' }
    });
  },

  createType: async (tenantId, { name, description, is_paid, paid_type, allow_encashment, year_end_policy, max_carry_forward, max_encash_days, encash_min_balance }) => {
    let finalPaid = is_paid !== undefined ? is_paid : true;
    let finalPaidType = paid_type || (finalPaid ? 'FULL' : 'NONE');
    if (paid_type) {
      finalPaid = paid_type !== 'NONE';
    }
    const finalEncash = allow_encashment !== undefined ? Boolean(allow_encashment) : (year_end_policy === 'ENCASH');
    return prisma.leave_types.create({
      data: {
        tenant_id: Number(tenantId),
        name,
        description: description || null,
        is_paid: finalPaid,
        paid_type: finalPaidType,
        allow_encashment: finalEncash,
        year_end_policy: year_end_policy || (finalEncash ? 'ENCASH' : 'LAPSE'),
        max_carry_forward: max_carry_forward ? Number(max_carry_forward) : 0,
        max_encash_days: max_encash_days ? Number(max_encash_days) : 0,
        encash_min_balance: encash_min_balance ? Number(encash_min_balance) : 0
      }
    });
  },

  findTypeById: async (id) => {
    return prisma.leave_types.findUnique({ where: { id: Number(id) } });
  },

  deleteType: async (id, userId) => {
    return prisma.leave_types.update({
      where: { id: Number(id) },
      data: {
        is_deleted: true,
        deleted_by: userId,
        deleted_at: new Date()
      }
    });
  },

findHolidayById: async (id) => {
    return prisma.public_holidays.findUnique({ where: { id: Number(id) } });
  },

  getBalanceForEmployee: async (employeeId, year) => {
    return prisma.leave_balances.findMany({
      where: { employee_id: Number(employeeId), year: Number(year) },
      include: { leave_type: true }
    });
  },

  getAllBalances: async (tenantId, year, branchId = null) => {
    const where = {
      year: Number(year),
      employee: { tenant_id: Number(tenantId) }
    };
    if (branchId) {
      where.employee.branch_id = Number(branchId);
    }
    return prisma.leave_balances.findMany({
      where,
      include: {
        leave_type: true,
        employee: {
          include: {
            users: { select: { name: true } },
            department: true,
            branch: true
          }
        }
      },
      orderBy: { employee_id: 'asc' }
    });
  },

  upsertBalance: async (employeeId, leaveTypeId, year, totalAllocated, tx = prisma) => {
    return tx.leave_balances.upsert({
      where: {
        employee_id_leave_type_id_year: {
          employee_id: Number(employeeId),
          leave_type_id: Number(leaveTypeId),
          year: Number(year)
        }
      },
      update: { total_allocated: Number(totalAllocated), updated_at: new Date() },
      create: {
        employee_id: Number(employeeId),
        leave_type_id: Number(leaveTypeId),
        year: Number(year),
        total_allocated: Number(totalAllocated),
        used: 0
      },
      include: { leave_type: true }
    });
  },

  deductBalance: async (employeeId, leaveTypeId, year, days, tx = prisma) => {
    return tx.leave_balances.updateMany({
      where: {
        employee_id: Number(employeeId),
        leave_type_id: Number(leaveTypeId),
        year: Number(year)
      },
      data: {
        used: { increment: Number(days) },
        updated_at: new Date()
      }
    });
  },

  restoreBalance: async (employeeId, leaveTypeId, year, days, tx = prisma) => {
    
    const balance = await tx.leave_balances.findFirst({
      where: {
        employee_id: Number(employeeId),
        leave_type_id: Number(leaveTypeId),
        year: Number(year)
      }
    });
    const currentUsed = balance ? Number(balance.used) : 0;
    const safeDecrement = Math.min(Number(days), currentUsed);
    if (safeDecrement <= 0) return { count: 0 };

    return tx.leave_balances.updateMany({
      where: {
        employee_id: Number(employeeId),
        leave_type_id: Number(leaveTypeId),
        year: Number(year)
      },
      data: {
        used: { decrement: safeDecrement },
        updated_at: new Date()
      }
    });
  },

listHolidays: async (tenantId, year = null) => {
    const where = { tenant_id: Number(tenantId), is_deleted: false };
    if (year) {
      const start = new Date(`${year}-01-01T00:00:00.000Z`);
      const end = new Date(`${year}-12-31T23:59:59.999Z`);
      where.date = { gte: start, lte: end };
    }
    return prisma.public_holidays.findMany({
      where,
      include: { group: true },
      orderBy: { date: 'asc' }
    });
  },

  getHolidaysInRange: async (tenantId, startDate, endDate) => {
    return prisma.public_holidays.findMany({
      where: {
        tenant_id: Number(tenantId),
        date: { gte: new Date(startDate), lte: new Date(endDate) },
        is_deleted: false
      }
    });
  },

  createHoliday: async (tenantId, { name, date, end_date, group_id }) => {
    if (end_date && end_date !== date) {
      let current = new Date(date);
      const end = new Date(end_date);
      const created = [];
      while (current <= end) {
        const item = await prisma.public_holidays.create({
          data: {
            tenant_id: Number(tenantId),
            name,
            date: new Date(current),
            group_id: group_id ? Number(group_id) : null
          },
          include: { group: true }
        });
        created.push(item);
        current.setDate(current.getDate() + 1);
      }
      return created[0];
    }
    return prisma.public_holidays.create({
      data: { 
        tenant_id: Number(tenantId), 
        name, 
        date: new Date(date),
        group_id: group_id ? Number(group_id) : null
      },
      include: { group: true }
    });
  },

  deleteHoliday: async (id, userId) => {
    return prisma.public_holidays.update({
      where: { id: Number(id) },
      data: {
        is_deleted: true,
        deleted_by: userId,
        deleted_at: new Date()
      }
    });
  },

  getApprovedLeavesInRange: async (employeeIds, startDate, endDate) => {
    return prisma.leave_requests.findMany({
      where: {
        employee_id: { in: employeeIds.map(Number) },
        status: 'APPROVED',
        OR: [
          {
            start_date: { lte: new Date(endDate) },
            end_date: { gte: new Date(startDate) }
          }
        ]
      }
    });
  },

  isOnLeaveToday: async (employeeId, date) => {
    const d = new Date(date);
    return prisma.leave_requests.findFirst({
      where: {
        employee_id: Number(employeeId),
        status: 'APPROVED',
        start_date: { lte: d },
        end_date: { gte: d }
      },
      include: { leave_type: { select: { name: true } } }
    });
  },

create: async (data) => {
    const {
      employee_id, leave_type_id, start_date, end_date, duration_type, half_day_period, days_requested,
      reason, is_extra, handover_to_employee_id, handover_notes
    } = data;
    return prisma.leave_requests.create({
      data: {
        employee_id: Number(employee_id),
        leave_type_id: leave_type_id ? Number(leave_type_id) : null,
        start_date: new Date(start_date),
        end_date: new Date(end_date),
        duration_type: duration_type || 'FULL_DAY',
        half_day_period: half_day_period || null,
        days_requested: Number(days_requested),
        reason,
        is_extra: Boolean(is_extra),
        handover_to_employee_id: handover_to_employee_id ? Number(handover_to_employee_id) : null,
        handover_notes: handover_notes || null
      },
      include: leaveRequestInclude()
    });
  },

  findById: async (id) => {
    return prisma.leave_requests.findUnique({
      where: { id: Number(id) },
      include: leaveRequestInclude()
    });
  },

  listByEmployee: async (employeeId) => {
    return prisma.leave_requests.findMany({
      where: { employee_id: Number(employeeId) },
      include: leaveRequestInclude(),
      orderBy: { applied_at: 'desc' }
    });
  },

listByEmployeePaginated: async (employeeId, skip = 0, take = 50) => {
    const [rows, total] = await Promise.all([
      prisma.leave_requests.findMany({
        where: { employee_id: Number(employeeId) },
        include: leaveRequestInclude(),
        orderBy: { applied_at: 'desc' },
        skip: Number(skip),
        take: Number(take)
      }),
      prisma.leave_requests.count({
        where: { employee_id: Number(employeeId) }
      })
    ]);
    return { rows, total };
  },

listPendingForDeptHead: async (departmentId, tenantId) => {
    return prisma.leave_requests.findMany({
      where: {
        status: { in: ['PENDING', 'CANCELLATION_PENDING'] },
        employee: {
          department_id: Number(departmentId),
          tenant_id: Number(tenantId)
        }
      },
      include: leaveRequestInclude(),
      orderBy: { applied_at: 'asc' }
    });
  },

listPendingForHR: async (tenantId, branchId = null) => {
    const where = {
      status: { in: ['DEPT_APPROVED', 'CANCELLATION_DEPT_APPROVED'] },
      employee: { tenant_id: Number(tenantId) }
    };
    if (branchId) {
      where.employee.branch_id = Number(branchId);
    }
    return prisma.leave_requests.findMany({
      where,
      include: leaveRequestInclude(),
      orderBy: { applied_at: 'asc' }
    });
  },

listAllForTenant: async (tenantId, branchId = null) => {
    const where = { employee: { tenant_id: Number(tenantId) } };
    if (branchId) {
      where.employee.branch_id = Number(branchId);
    }
    return prisma.leave_requests.findMany({
      where,
      include: leaveRequestInclude(),
      orderBy: { applied_at: 'desc' }
    });
  },

  updateDeptHeadReview: async (id, deptHeadStatus, overallStatus, reviewerId, note, tx = prisma) => {
    return tx.leave_requests.update({
      where: { id: Number(id) },
      data: {
        dept_head_status: deptHeadStatus,
        dept_head_id: Number(reviewerId),
        dept_head_reviewed_at: new Date(),
        dept_head_note: note || null,
        status: overallStatus
      },
      include: leaveRequestInclude()
    });
  },

  updateHRReview: async (id, hrStatus, overallStatus, reviewerId, note, tx = prisma) => {
    return tx.leave_requests.update({
      where: { id: Number(id) },
      data: {
        hr_status: hrStatus,
        hr_reviewer_id: Number(reviewerId),
        hr_reviewed_at: new Date(),
        hr_note: note || null,
        status: overallStatus
      },
      include: leaveRequestInclude()
    });
  },

  cancel: async (id) => {
    return prisma.leave_requests.update({
      where: { id: Number(id) },
      data: { status: 'CANCELLED', cancelled_at: new Date() },
      include: leaveRequestInclude()
    });
  }
};

function leaveRequestInclude() {
  return {
    employee: {
      include: {
        users: { select: { name: true, email: true } },
        department: { select: { id: true, name: true } },
        branch: { select: { id: true, name: true } }
      }
    },
    leave_type: true,
    handover_employee: {
      include: { users: { select: { name: true } } }
    },
    dept_head: { select: { id: true, name: true } },
    hr_reviewer: { select: { id: true, name: true } }
  };
}

module.exports = { leaveModel, countWorkingDays };
