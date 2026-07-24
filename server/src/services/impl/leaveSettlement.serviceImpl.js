const LeaveSettlementService = require('../leaveSettlement.service');
const leaveSettlementModel = require('../../models/leaveSettlementModel');
const prisma = require('../../lib/prisma');
const BadRequestError = require('../../exceptions/BadRequestError');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const logger = require('../../utils/logger');
const { assertTenantOwnership } = require('../../utils/tenantGuard');
const { multiply, divide, toNumber } = require('../../utils/decimalCalc');

function getEquivalentFiscalYears(fiscalYear) {
  if (!fiscalYear) return [];
  const parts = String(fiscalYear).split('/');
  const primaryYear = parseInt(parts[0]);
  if (isNaN(primaryYear)) return [fiscalYear];

  const equivalents = [fiscalYear];

  if (primaryYear > 2050) {
    const adYear = primaryYear - 57;
    equivalents.push(String(adYear));
    if (parts.length > 1) {
      const adNext = adYear + 1;
      equivalents.push(`${adYear}/${String(adNext).slice(-2)}`);
    }
  } else {
    const bsYear = primaryYear + 57;
    equivalents.push(String(bsYear));
    if (parts.length > 1) {
      const bsNext = bsYear + 1;
      equivalents.push(`${bsYear}/${String(bsNext).slice(-2)}`);
    }
  }
  return equivalents;
}

function getEquivalentBalanceYears(balanceYear) {
  if (isNaN(balanceYear)) return [];
  const equivalents = [balanceYear];
  if (balanceYear > 2050) {
    equivalents.push(balanceYear - 57);
  } else {
    equivalents.push(balanceYear + 57);
  }
  return equivalents;
}

class LeaveSettlementServiceImpl extends LeaveSettlementService {

async getEligibleEmployees(tenantId, fiscalYear, userId, role, month = 'YEARLY') {
    const yearParts = fiscalYear.split('/');
    const balanceYear = parseInt(yearParts[0]);
    if (isNaN(balanceYear)) {
      throw new BadRequestError('Invalid fiscal year format. Use format like "2082/83" or "2025"');
    }

    const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(userId, role);

    logger.info('getEligibleEmployees Scope: ' + JSON.stringify(scope));

const empWhere = { tenant_id: Number(tenantId), is_active: true };
    if (scope.scope === 'BRANCH') {
      empWhere.branch_id = scope.branchId;
    } else if (scope.scope === 'DEPARTMENT') {
      empWhere.branch_id = scope.branchId;
      empWhere.department_id = scope.departmentId;
    }

    logger.info('getEligibleEmployees Query Where: ' + JSON.stringify(empWhere));

const balanceYears = getEquivalentBalanceYears(balanceYear);
    const employees = await prisma.employees.findMany({
      where: empWhere,
      include: {
        users: { select: { name: true } },
        department: { select: { name: true } },
        branch: { select: { name: true } },
        leave_balances: {
          where: { year: { in: balanceYears } },
          include: { leave_type: true }
        }
      },
      orderBy: { id: 'asc' }
    });

const fiscalYears = getEquivalentFiscalYears(fiscalYear);
    const employeeIds = employees.map(e => e.id);
    const existingSettlements = await prisma.leave_settlements.findMany({
      where: { 
        tenant_id: Number(tenantId), 
        fiscal_year: { in: fiscalYears },
        month: month,
        employee_id: { in: employeeIds }
      }
    });
    const settlementMap = {};
    for (const s of existingSettlements) {
      settlementMap[`${s.employee_id}_${s.leave_type_id}`] = s;
    }

const result = [];
    for (const emp of employees) {
      for (const bal of emp.leave_balances) {
        const remaining = Number(bal.total_allocated) - Number(bal.used);
        if (remaining <= 0) continue;

        const existing = settlementMap[`${emp.id}_${bal.leave_type_id}`];
        const isEncashable = bal.leave_type?.allow_encashment ?? (bal.leave_type?.year_end_policy === 'ENCASH' || (bal.leave_type?.max_encash_days || 0) > 0);
        result.push({
          employee_id: emp.id,
          employee_name: emp.users?.name || '',
          department: emp.department?.name || '',
          branch: emp.branch?.name || '',
          leave_type_id: bal.leave_type_id,
          leave_type_name: bal.leave_type?.name || '',
          allow_encashment: isEncashable,
          total_allocated: Number(bal.total_allocated),
          total_used: Number(bal.used),
          remaining_balance: remaining,
          basic_salary: Number(emp.basic_salary),
          daily_rate: Number(emp.basic_salary) / 30,
          existing_settlement: existing ? {
            id: existing.id,
            action: existing.action,
            status: existing.status,
            encash_days: Number(existing.encash_days || 0),
            carry_forward_days: Number(existing.carry_forward_days || 0),
            lapsed_days: Number(existing.lapsed_days || 0)
          } : null
        });
      }
    }

    return result;
  }

async createOrUpdateSettlement(tenantId, data, userId, role) {
    const { employee_id, leave_type_id, fiscal_year, month, action, encash_days, carry_forward_days } = data;
    const finalMonth = month || 'YEARLY';

const yearParts = fiscal_year.split('/');
    const balanceYear = parseInt(yearParts[0]);
    if (isNaN(balanceYear)) throw new BadRequestError('Invalid fiscal year format');

const employee = await prisma.employees.findFirst({
      where: { id: Number(employee_id), tenant_id: Number(tenantId) }
    });
    if (!employee) throw new NotFoundError('Employee not found');

const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(userId, role);
    if (scope.scope === 'BRANCH' && employee.branch_id !== scope.branchId) {
      throw new ForbiddenError('You can only manage settlements for employees in your branch');
    }
    if (scope.scope === 'DEPARTMENT' && (employee.branch_id !== scope.branchId || employee.department_id !== scope.departmentId)) {
      throw new ForbiddenError('You can only manage settlements for employees in your department');
    }

const balanceYears = getEquivalentBalanceYears(balanceYear);
    const balance = await prisma.leave_balances.findFirst({
      where: { employee_id: Number(employee_id), leave_type_id: Number(leave_type_id), year: { in: balanceYears } }
    });
    if (!balance) throw new BadRequestError('No leave balance found for this employee/type/year');

    const totalAllocated = Number(balance.total_allocated);
    const used = Number(balance.used);
    const remaining = totalAllocated - used;
    if (remaining <= 0) throw new BadRequestError('Employee has no remaining balance to settle');

const leaveType = await prisma.leave_types.findUnique({ where: { id: Number(leave_type_id) } });
    if (!leaveType) throw new NotFoundError('Leave type not found');

let finalEncashDays = 0;
    let finalCarryDays = 0;
    let finalLapsedDays = 0;
    const dailyRate = toNumber(divide(Number(employee.basic_salary), 30, 2));

    if (action === 'LAPSE') {
      finalLapsedDays = remaining;
    } else if (action === 'CARRY_FORWARD') {
      const maxCarry = leaveType.max_carry_forward || 365;
      finalCarryDays = Math.min(carry_forward_days ?? remaining, remaining, maxCarry);
      finalLapsedDays = remaining - finalCarryDays;
    } else if (action === 'ENCASH') {
      const isEncashable = leaveType.allow_encashment ?? (leaveType.year_end_policy === 'ENCASH' || (leaveType.max_encash_days || 0) > 0);
      if (!isEncashable) {
        throw new BadRequestError(`Encashment is not allowed for leave type "${leaveType.name}". Admin must allow encashment for this leave type.`);
      }
      const minBal = leaveType.encash_min_balance || 0;
      if (remaining < minBal) {
        throw new BadRequestError(`Employee must have at least ${minBal} days remaining to be eligible for encashment`);
      }
      const maxEncash = leaveType.max_encash_days || 365;
      finalEncashDays = Math.min(encash_days ?? remaining, remaining, maxEncash);
      finalLapsedDays = remaining - finalEncashDays;
    } else {
      throw new BadRequestError('Invalid action. Must be LAPSE, CARRY_FORWARD, or ENCASH');
    }

const fiscalYears = getEquivalentFiscalYears(fiscal_year);
    const existing = await prisma.leave_settlements.findFirst({
      where: { employee_id: Number(employee_id), leave_type_id: Number(leave_type_id), fiscal_year: { in: fiscalYears }, month: finalMonth }
    });
    if (existing && (existing.status === 'APPROVED' || existing.status === 'PROCESSED')) {
      throw new BadRequestError(`This settlement is already ${existing.status.toLowerCase()}. Cannot modify.`);
    }

    const isAdminAction = (role === 'ADMIN' || role === 'SUPER_ADMIN') && (action === 'LAPSE' || action === 'ENCASH');

    const settlementData = {
      tenant_id: Number(tenantId),
      total_allocated: totalAllocated,
      total_used: used,
      remaining_balance: remaining,
      action,
      encash_days: finalEncashDays,
      carry_forward_days: finalCarryDays,
      lapsed_days: finalLapsedDays,
      encash_amount: toNumber(multiply(finalEncashDays, dailyRate)),
      encash_rate_per_day: dailyRate,
      status: isAdminAction ? 'APPROVED' : 'HR_SUBMITTED',
      submitted_by: userId,
      submitted_at: new Date(),
      ...(isAdminAction && { approved_by: userId })
    };

    let result;
    if (existing) {
      result = await leaveSettlementModel.update(existing.id, { ...settlementData, fiscal_year });
    } else {
      result = await leaveSettlementModel.upsert(employee_id, leave_type_id, fiscal_year, finalMonth, settlementData);
    }

    const auditLogService = require('./auditLog.serviceImpl');
    await auditLogService.logAction(
      userId,
      isAdminAction ? 'LEAVE_SETTLEMENT_APPROVE' : 'LEAVE_SETTLEMENT_SUBMIT',
      'leave_settlements',
      result.id,
      {
        employeeId: Number(employee_id),
        action: action,
        fiscal_year: fiscal_year,
        month: finalMonth,
        branchId: employee.branch_id,
        departmentId: employee.department_id
      }
    );

    logger.info(`Settlement created/updated by user ${userId} for employee ${employee_id}, type ${leave_type_id}, action: ${action}`);
    return result;
  }

async listSettlements(tenantId, filters = {}, userId = null, role = null) {
    const finalFilters = { ...filters };

    if (userId && role) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(userId, role);
      if (scope.scope === 'BRANCH') {
        finalFilters.branchId = scope.branchId;
      }
    }

    if (finalFilters.fiscal_year) {
      finalFilters.fiscal_year = getEquivalentFiscalYears(finalFilters.fiscal_year);
    }

    return leaveSettlementModel.findByTenant(tenantId, finalFilters);
  }

async approveSettlement(id, userId, role, tenantId = null) {
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Only Admin can approve settlements');
    }

    const settlement = await leaveSettlementModel.findById(id);
    assertTenantOwnership(settlement, tenantId, { role, entity: 'settlement', action: 'manage' });
    if (settlement.status !== 'HR_SUBMITTED') {
      throw new BadRequestError(`Settlement must be in HR_SUBMITTED status to approve. Current: ${settlement.status}`);
    }

    const updated = await leaveSettlementModel.update(id, {
      status: 'APPROVED',
      approved_by: userId
    });

    const auditLogService = require('./auditLog.serviceImpl');
    await auditLogService.logAction(
      userId,
      'LEAVE_SETTLEMENT_APPROVE',
      'leave_settlements',
      updated.id,
      {
        employeeId: Number(updated.employee_id),
        action: updated.action,
        fiscal_year: updated.fiscal_year,
        month: updated.month,
        branchId: updated.employee?.branch_id,
        departmentId: updated.employee?.department_id
      }
    );

    return updated;
  }

async rejectSettlement(id, userId, role, note = null, tenantId = null) {
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Only Admin can reject settlements');
    }

    const settlement = await leaveSettlementModel.findById(id);
    assertTenantOwnership(settlement, tenantId, { role, entity: 'settlement', action: 'manage' });
    if (settlement.status !== 'HR_SUBMITTED') {
      throw new BadRequestError(`Settlement must be in HR_SUBMITTED status to reject. Current: ${settlement.status}`);
    }

    const updated = await leaveSettlementModel.update(id, {
      status: 'REJECTED',
      approved_by: userId,
      admin_note: note || null
    });

    const auditLogService = require('./auditLog.serviceImpl');
    await auditLogService.logAction(
      userId,
      'LEAVE_SETTLEMENT_REJECT',
      'leave_settlements',
      updated.id,
      {
        employeeId: Number(updated.employee_id),
        action: updated.action,
        fiscal_year: updated.fiscal_year,
        month: updated.month,
        branchId: updated.employee?.branch_id,
        departmentId: updated.employee?.department_id,
        note: note
      }
    );

    return updated;
  }

async bulkApprove(tenantId, fiscalYear, userId, role, month = 'YEARLY') {
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Only Admin can approve settlements');
    }

    const fiscalYears = getEquivalentFiscalYears(fiscalYear);
    const pending = await leaveSettlementModel.findByTenant(tenantId, {
      fiscal_year: fiscalYears,
      month: month,
      status: 'HR_SUBMITTED'
    });

    if (pending.length === 0) {
      throw new BadRequestError('No HR-submitted settlements found to approve');
    }

    const auditLogService = require('./auditLog.serviceImpl');
    let count = 0;
    for (const s of pending) {
      const updated = await leaveSettlementModel.update(s.id, { status: 'APPROVED', approved_by: userId });
      await auditLogService.logAction(
        userId,
        'LEAVE_SETTLEMENT_APPROVE',
        'leave_settlements',
        updated.id,
        {
          employeeId: Number(updated.employee_id),
          action: updated.action,
          fiscal_year: updated.fiscal_year,
          month: updated.month,
          branchId: updated.employee?.branch_id,
          departmentId: updated.employee?.department_id
        }
      );
      count++;
    }

    return { approved: count };
  }

async processSettlements(tenantId, fiscalYear, userId, role, month = 'YEARLY') {
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Only Admin can process settlements');
    }

    const fiscalYears = getEquivalentFiscalYears(fiscalYear);
    const settlements = await leaveSettlementModel.findByTenant(tenantId, {
      fiscal_year: fiscalYears,
      month: month,
      status: 'APPROVED'
    });

    if (settlements.length === 0) {
      throw new BadRequestError('No approved settlements found to process for this fiscal year.');
    }

    const auditLogService = require('./auditLog.serviceImpl');
    await prisma.$transaction(async (tx) => {
      for (const s of settlements) {
        
        if (Number(s.carry_forward_days) > 0) {
          const sYearParts = s.fiscal_year.split('/');
          const sCurrentYear = parseInt(sYearParts[0]);
          const sNextYear = sCurrentYear + 1;

          const existingBalance = await tx.leave_balances.findFirst({
            where: {
              employee_id: s.employee_id,
              leave_type_id: s.leave_type_id,
              year: sNextYear
            }
          });

          if (existingBalance) {
            await tx.leave_balances.update({
              where: { id: existingBalance.id },
              data: {
                carried_forward: Number(s.carry_forward_days),
                total_allocated: { increment: Number(s.carry_forward_days) },
                updated_at: new Date()
              }
            });
          } else {
            await tx.leave_balances.create({
              data: {
                employee_id: s.employee_id,
                leave_type_id: s.leave_type_id,
                year: sNextYear,
                total_allocated: Number(s.carry_forward_days),
                carried_forward: Number(s.carry_forward_days),
                used: 0
              }
            });
          }
        }

const updated = await tx.leave_settlements.update({
          where: { id: s.id },
          data: { status: 'PROCESSED', processed_at: new Date(), updated_at: new Date() }
        });

        await auditLogService.logAction(
          userId,
          'LEAVE_SETTLEMENT_PROCESS',
          'leave_settlements',
          updated.id,
          {
            employeeId: Number(updated.employee_id),
            action: updated.action,
            fiscal_year: updated.fiscal_year,
            month: updated.month,
            branchId: s.employee?.branch_id,
            departmentId: s.employee?.department_id
          }
        );
      }
    });

    logger.info(`Processed ${settlements.length} settlements for fiscal year ${fiscalYear}`);
    return { processed: settlements.length };
  }

async getSettlementSummary(tenantId, fiscalYear, userId = null, role = null, month = 'YEARLY') {
    const fiscalYears = getEquivalentFiscalYears(fiscalYear);
    const filters = { fiscal_year: fiscalYears, month };
    if (userId && role) {
      const { getUserScope } = require('../../utils/authScope');
      const scope = await getUserScope(userId, role);
      if (scope.scope === 'BRANCH') filters.branchId = scope.branchId;
    }

    const settlements = await leaveSettlementModel.findByTenant(tenantId, filters);

    return {
      total: settlements.length,
      draft: settlements.filter(s => s.status === 'DRAFT').length,
      hr_submitted: settlements.filter(s => s.status === 'HR_SUBMITTED').length,
      approved: settlements.filter(s => s.status === 'APPROVED').length,
      processed: settlements.filter(s => s.status === 'PROCESSED').length,
      rejected: settlements.filter(s => s.status === 'REJECTED').length,
      totalEncashDays: settlements.reduce((sum, s) => sum + Number(s.encash_days || 0), 0),
      totalCarryDays: settlements.reduce((sum, s) => sum + Number(s.carry_forward_days || 0), 0),
      totalLapsedDays: settlements.reduce((sum, s) => sum + Number(s.lapsed_days || 0), 0),
      totalEncashAmount: settlements.reduce((sum, s) => sum + Number(s.encash_amount || 0), 0)
    };
  }

async resetSettlement(id, userId, role, tenantId = null) {
    const settlement = await leaveSettlementModel.findById(id);
    assertTenantOwnership(settlement, tenantId, { role, entity: 'settlement', action: 'reset' });

    if (settlement.status === 'PROCESSED') {
      throw new BadRequestError(`Cannot reset a settlement that is already processed`);
    }
    if (settlement.status === 'APPROVED' && role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
      throw new BadRequestError(`Only Admin can reset an approved settlement`);
    }

const { getUserScope } = require('../../utils/authScope');
    const scope = await getUserScope(userId, role);
    if (scope.scope === 'BRANCH' && settlement.employee?.branch_id !== scope.branchId) {
      throw new ForbiddenError('You can only reset settlements for employees in your branch');
    }
    if (scope.scope === 'DEPARTMENT' &&
        (settlement.employee?.branch_id !== scope.branchId ||
         settlement.employee?.department_id !== scope.departmentId)) {
      throw new ForbiddenError('You can only reset settlements for employees in your department');
    }

    await leaveSettlementModel.softDelete(id, userId);

    const auditLogService = require('./auditLog.serviceImpl');
    await auditLogService.logAction(
      userId,
      'LEAVE_SETTLEMENT_RESET',
      'leave_settlements',
      Number(id),
      {
        employeeId: Number(settlement.employee_id),
        action: settlement.action,
        fiscal_year: settlement.fiscal_year,
        month: settlement.month,
        branchId: settlement.employee?.branch_id,
        departmentId: settlement.employee?.department_id
      }
    );

    logger.info(`Settlement ${id} reset (soft deleted) by user ${userId}`);
    return { deleted: true, id: Number(id) };
  }
}

module.exports = new LeaveSettlementServiceImpl();
