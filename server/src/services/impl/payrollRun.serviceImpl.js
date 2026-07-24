const prisma = require('../../lib/prisma');
const employeeModel = require('../../models/employeeModel');
const systemSettingsModel = require('../../models/systemSettingsModel');
const { getEmployeeWorkDays } = require('../../utils/workDaysHelper');
const BadRequestError = require('../../exceptions/BadRequestError');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const logger = require('../../utils/logger');
const { add, subtract, multiply, divide, percentage, round, toNumber } = require('../../utils/decimalCalc');

const DEFAULT_TDS_SLABS = [
  { min: 0, max: 500000, rate: 1 },
  { min: 500001, max: 700000, rate: 10 },
  { min: 700001, max: 1000000, rate: 20 },
  { min: 1000001, max: 2000000, rate: 27 },
  { min: 2000001, max: Infinity, rate: 29 }
];

const DEFAULT_SST = { rate: 1, mandatory: true, applied_to: 'basic_salary', deductible: false };
const DEFAULT_SSF = { employee_rate: 11, employer_rate: 20, mandatory: true, applied_to: 'gross_salary', waives_sst: true, deductible_cap: 500000 };
const DEFAULT_PF = { employee_rate: 10, employer_rate: 10, mandatory: true, applied_to: 'basic_salary', deductible_cap: 500000 };
const DEFAULT_CIT = { rate: 0, mandatory: false, applied_to: 'gross_salary', deductible_cap: 500000 };

const DEFAULT_SSF_EMPLOYEE_RATE = 11;
const DEFAULT_SSF_EMPLOYER_RATE = 20;
const DEFAULT_CIT_RATE = 0;

async function getPayrollSettings(tenantId) {
  const tdsRaw = await systemSettingsModel.getSetting(`${tenantId}_tds_slabs`);
  const sstRaw = await systemSettingsModel.getSetting(`${tenantId}_sst_rates`);
  const ssfRaw = await systemSettingsModel.getSetting(`${tenantId}_ssf_rates`);
  const pfRaw = await systemSettingsModel.getSetting(`${tenantId}_pf_rates`);
  const citRaw = await systemSettingsModel.getSetting(`${tenantId}_cit_rate`);
  const schemeRaw = await systemSettingsModel.getSetting(`${tenantId}_payroll_scheme`);

  const prisma = require('../../lib/prisma');
  const tenant = (prisma && prisma.tenants) ? await prisma.tenants.findUnique({
    where: { id: Number(tenantId) },
    select: { ssf_number: true, pf_number: true }
  }).catch(() => null) : null;

  return {
    tds_slabs: tdsRaw || DEFAULT_TDS_SLABS,
    sst: sstRaw || DEFAULT_SST,
    ssf: ssfRaw || DEFAULT_SSF,
    pf: pfRaw || DEFAULT_PF,
    cit: citRaw || DEFAULT_CIT,
    scheme: schemeRaw || { option: 'BOTH' },
    ssf_number: tenant?.ssf_number || '',
    pf_number: tenant?.pf_number || ''
  };
}

async function updatePayrollSettings(tenantId, { tds_slabs, ssf, cit, scheme, ssf_number, pf_number }) {
  if (tds_slabs !== undefined) {
    await systemSettingsModel.setSetting(`${tenantId}_tds_slabs`, tds_slabs);
  }
  if (ssf !== undefined) {
    await systemSettingsModel.setSetting(`${tenantId}_ssf_rates`, ssf);
  }
  if (cit !== undefined) {
    await systemSettingsModel.setSetting(`${tenantId}_cit_rate`, cit);
  }
  if (scheme !== undefined) {
    await systemSettingsModel.setSetting(`${tenantId}_payroll_scheme`, scheme);
  }

  const prisma = require('../../lib/prisma');
  if (ssf_number !== undefined || pf_number !== undefined) {
    await prisma.tenants.update({
      where: { id: Number(tenantId) },
      data: {
        ssf_number: ssf_number !== undefined ? ssf_number : undefined,
        pf_number: pf_number !== undefined ? pf_number : undefined
      }
    });
  }

  return getPayrollSettings(tenantId);
}

function calculateAnnualTDS(annualGross, slabs) {
  let tax = 0;
  let remaining = annualGross;

  for (const slab of slabs) {
    const slabMax = slab.max === Infinity || slab.max === null ? Infinity : slab.max;
    const slabMin = slab.min;
    const slabWidth = slabMax === Infinity ? remaining : (slabMax - slabMin + 1);
    const taxable = Math.min(remaining, slabWidth);
    
    if (taxable <= 0) break;
    tax += taxable * (slab.rate / 100);
    remaining -= taxable;
  }

  return tax;
}

async function generatePayrollRun(tenantId, month, year, userId) {
  
  const existing = await prisma.payroll_runs.findFirst({
    where: { tenant_id: Number(tenantId), month, year, is_deleted: false }
  });
  if (existing) {
    
    if (existing.is_active === false) {
      await prisma.payroll_runs.update({
        where: { id: existing.id },
        data: {
          is_deleted: true,
          deleted_by: userId,
          deleted_at: new Date()
        }
      });
    } else if (existing.status === 'FINALIZED' || existing.status === 'PAID') {
      throw new BadRequestError(`Payroll for ${month}/${year} is already finalized. Cannot regenerate.`);
    } else {
      
      await prisma.payroll_runs.update({
        where: { id: existing.id },
        data: {
          is_deleted: true,
          deleted_by: userId,
          deleted_at: new Date()
        }
      });
    }
  }

await prisma.payroll_runs.deleteMany({
    where: { tenant_id: Number(tenantId), month, year, is_deleted: true }
  });

const settings = await getPayrollSettings(tenantId);
  const { tds_slabs, ssf, cit } = settings;

let startDate, endDate;
  let daysInMonth = 30;
  const isBS = year > 2050;
  if (month === 0) {
    if (isBS) {
      const NepaliDate = require('nepali-date-converter').default;
      startDate = new NepaliDate(year, 0, 1).toJsDate();
      let chaitraEnd = 30;
      for (let d = 32; d >= 28; d--) {
        try {
          const test = new NepaliDate(year, 11, d);
          if (test.getMonth() === 11 && test.getYear() === year) {
            chaitraEnd = d;
            break;
          }
        } catch { continue; }
      }
      endDate = new NepaliDate(year, 11, chaitraEnd).toJsDate();
      daysInMonth = 365;
    } else {
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31);
      daysInMonth = 365;
    }
  } else {
    if (isBS) {
      const NepaliDate = require('nepali-date-converter').default;
      
      const bsMonth = month - 1;
      startDate = new NepaliDate(year, bsMonth, 1).toJsDate();

let monthLength = 30;
      for (let d = 32; d >= 28; d--) {
        try {
          const test = new NepaliDate(year, bsMonth, d);
          if (test.getMonth() === bsMonth && test.getYear() === year) {
            monthLength = d;
            break;
          }
        } catch { continue; }
      }
      endDate = new NepaliDate(year, bsMonth, monthLength).toJsDate();
      daysInMonth = monthLength;
    } else {
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0); 
      daysInMonth = endDate.getDate();
    }
  }

const employees = await prisma.employees.findMany({
    where: { tenant_id: Number(tenantId), is_active: true },
    include: {
      deductions: { where: { is_active: true } },
      employee_allowances: {
        where: { 
          is_active: true,
          created_at: { lte: endDate }
        },
        include: { allowance_type: true }
      },
      users: { select: { name: true } }
    }
  });

  if (employees.length === 0) {
    throw new BadRequestError('No active employees found for this tenant');
  }

const attendanceRecords = await prisma.attendance.findMany({
    where: {
      employee_id: { in: employees.map(e => e.id) },
      date: { gte: startDate, lte: endDate }
    }
  });
  const attendanceMap = {};
  for (const r of attendanceRecords) {
    if (!attendanceMap[r.employee_id]) attendanceMap[r.employee_id] = 0;
    attendanceMap[r.employee_id]++;
  }

let possibleMonths = ['YEARLY', '0'];
  if (month !== 0) {
    const bsMonths = ['Baishakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];
    const adMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    possibleMonths = [
      bsMonths[month - 1],
      adMonths[month - 1],
      String(month),
      String(month).padStart(2, '0')
    ];
  }

  const encashments = await prisma.leave_settlements.findMany({
    where: {
      tenant_id: Number(tenantId),
      status: { in: ['APPROVED', 'PROCESSED'] },
      month: { in: possibleMonths },
      encash_amount: { gt: 0 },
      payroll_run_id: null  
    }
  });
  const encashMap = {};
  for (const e of encashments) {
    encashMap[e.employee_id] = (encashMap[e.employee_id] || 0) + Number(e.encash_amount);
  }

const approvedLeaves = await prisma.leave_requests.findMany({
    where: {
      employee_id: { in: employees.map(e => e.id) },
      status: 'APPROVED',
      start_date: { lte: endDate },
      end_date: { gte: startDate }
    },
    include: {
      leave_type: true
    }
  });

const payslips = [];
  let totalGross = 0, totalNet = 0, totalTax = 0, totalSsf = 0, totalCit = 0;
  const isYearly = month === 0;

  for (const emp of employees) {
    const empWorkDays = await getEmployeeWorkDays(emp.id, tenantId);

let empTotalWorkingDays = 0;
    const curW = new Date(startDate);
    while (curW <= endDate) {
      if (empWorkDays.includes(curW.getDay())) empTotalWorkingDays++;
      curW.setDate(curW.getDate() + 1);
    }

let approvedLeaveDays = 0;
    let unpaidLeaves = 0;
    const empLeaves = approvedLeaves.filter(l => l.employee_id === emp.id);
    for (const leave of empLeaves) {
      const leaveStart = new Date(leave.start_date) > startDate ? new Date(leave.start_date) : startDate;
      const leaveEnd = new Date(leave.end_date) < endDate ? new Date(leave.end_date) : endDate;
      let daysCount = 0;
      const curL = new Date(leaveStart);
      while (curL <= leaveEnd) {
        if (empWorkDays.includes(curL.getDay())) daysCount++;
        curL.setDate(curL.getDate() + 1);
      }
      if (leave.duration_type === 'HALF_DAY') daysCount = 0.5;
      approvedLeaveDays += daysCount;
      if (leave.leave_type) {
        if (leave.leave_type.paid_type === 'NONE' || !leave.leave_type.is_paid) {
          unpaidLeaves += daysCount;
        } else if (leave.leave_type.paid_type === 'HALF') {
          unpaidLeaves += daysCount * 0.5;
        }
      }
    }
    const baseSalaryAmount = toNumber(add(0, Number(emp.basic_salary))) * (isYearly ? 12 : 1);

const daysPresent = attendanceMap[emp.id] || 0;
    let absentDays = 0;
    if (daysPresent > 0 || approvedLeaveDays > 0) {
      absentDays = Math.max(0, empTotalWorkingDays - daysPresent - approvedLeaveDays);
    }

    const totalUnpaidDays = unpaidLeaves + absentDays;
    
    let basicSalary = baseSalaryAmount;
    let absentDeduction = 0;
    if (totalUnpaidDays > 0 && daysInMonth > 0) {
      absentDeduction = toNumber(divide(multiply(baseSalaryAmount, totalUnpaidDays), daysInMonth, 2));
      basicSalary = toNumber(subtract(baseSalaryAmount, absentDeduction));
    }

    const leaveEncashment = toNumber(add(0, encashMap[emp.id] || 0));

let allowances = 0;
    if (emp.employee_allowances) {
      for (const ea of emp.employee_allowances) {
        if (!ea.allowance_type || ea.allowance_type.is_deleted) {
          continue;
        }
        if (ea.allowance_type.is_active === false) {
          const deactivationDate = new Date(ea.allowance_type.updated_at);
          const deactivationMonth = deactivationDate.getMonth() + 1;
          const deactivationYear = deactivationDate.getFullYear();

          if (ea.is_recurring) {
            if (month !== 0) {
              if (year > deactivationYear || (year === deactivationYear && month > deactivationMonth)) {
                continue;
              }
            } else {
              if (year > deactivationYear) {
                continue;
              }
            }
          }
        }
        if (ea.is_recurring === false) {
          const createdDate = new Date(ea.created_at);
          const createdMonth = createdDate.getMonth() + 1; 
          const createdYear = createdDate.getFullYear();
          if (month === 0) { 
            if (createdYear !== year) continue;
          } else { 
            if (createdMonth !== month || createdYear !== year) continue;
          }
        }

        if (ea.allowance_type.is_percentage) {
          allowances += toNumber(percentage(basicSalary, Number(ea.amount), 2));
        } else {
          allowances += Number(ea.amount) * (isYearly ? 12 : 1);
        }
      }
    }
    const computedAllowances = toNumber(allowances);

const initialGross = toNumber(add(add(baseSalaryAmount, computedAllowances), leaveEncashment));

let sstAmount = toNumber(percentage(basicSalary, settings.sst.rate, 2));

const hasSsf = emp.ssf_number && emp.ssf_number.trim() !== '';
    const schemeOption = settings.scheme ? settings.scheme.option : 'BOTH';
    const canHaveSsf = hasSsf && schemeOption !== 'PF';

    let ssfEmployee = 0;
    let ssfEmployer = 0;
    let ssfEmployeeDeductible = 0;  
    
    if (canHaveSsf) {
      ssfEmployer = toNumber(percentage(initialGross, settings.ssf.employer_rate, 2));
      
      sstAmount = 0;
    }

let pfEmployee = 0;
    let pfEmployer = 0;
    let pfEmployeeDeductible = 0;  
    
    const canHavePf = schemeOption === 'PF' || (schemeOption === 'BOTH' && (!canHaveSsf || emp.voluntary_pf));
    
    if (canHavePf) {
      pfEmployer = toNumber(percentage(basicSalary, settings.pf.employer_rate, 2));
    }

let grossSalary = initialGross;
    if (canHaveSsf) {
      grossSalary = toNumber(add(grossSalary, ssfEmployer));
    }
    if (canHavePf) {
      grossSalary = toNumber(add(grossSalary, pfEmployer));
    }

if (canHaveSsf) {
      ssfEmployee = toNumber(percentage(grossSalary, settings.ssf.employee_rate, 2));
      
      const annualCap = settings.ssf.deductible_cap || 500000;
      ssfEmployeeDeductible = Math.min(Number(ssfEmployee) * (isYearly ? 1 : 12), annualCap);
    }

    if (canHavePf) {
      pfEmployee = toNumber(percentage(basicSalary, settings.pf.employee_rate, 2));
      
      const annualCap = settings.pf.deductible_cap || 500000;
      pfEmployeeDeductible = Math.min(Number(pfEmployee) * (isYearly ? 1 : 12), annualCap);
    }

const citAmount = toNumber(add(0, Number(emp.cit_contribution_amount || 0))) * (isYearly ? 12 : 1);
    const annualCitCap = settings.cit.deductible_cap || 500000;
    const citDeductible = Math.min(Number(citAmount) * (isYearly ? 1 : 12), annualCitCap);

const totalDeductibleContributions = ssfEmployeeDeductible + pfEmployeeDeductible + citDeductible;

let taxAmount;
    let employeeTdsSlabs = tds_slabs;
    if (canHaveSsf) {
      employeeTdsSlabs = tds_slabs.map((slab, index) => {
        if (index === 0 && slab.rate === 1) {
          return { ...slab, rate: 0 };
        }
        return slab;
      });
    }

    if (isYearly) {
      const taxableIncome = toNumber(subtract(grossSalary, totalDeductibleContributions));
      taxAmount = calculateAnnualTDS(Math.max(0, taxableIncome), employeeTdsSlabs);
    } else {
      const annualGross = toNumber(multiply(grossSalary, 12));
      const annualDeductible = toNumber(multiply(totalDeductibleContributions, 1));
      const taxableIncome = toNumber(subtract(annualGross, annualDeductible));
      const annualTax = calculateAnnualTDS(Math.max(0, taxableIncome), employeeTdsSlabs);
      taxAmount = toNumber(divide(annualTax, 12, 2));
    }

let otherDeductions = 0;
    for (const d of emp.deductions) {
      if (d.is_percentage) {
        otherDeductions += toNumber(percentage(basicSalary, Number(d.amount), 2));
      } else {
        otherDeductions += Number(d.amount) * (isYearly ? 12 : 1);
      }
    }

const totalDeductions = toNumber(add(add(add(add(add(sstAmount, ssfEmployee), pfEmployee), taxAmount), citAmount), otherDeductions));
    const netSalary = toNumber(subtract(grossSalary, totalDeductions));

    payslips.push({
      employee_id: emp.id,
      basic_salary: basicSalary,
      allowances: computedAllowances,
      leave_encashment: leaveEncashment,
      gross_salary: grossSalary,
      ssf_employee: ssfEmployee,
      ssf_employer: ssfEmployer,
      tax_amount: taxAmount,
      cit_amount: citAmount,
      other_deductions: toNumber(round(otherDeductions, 2)),
      total_deductions: totalDeductions,
      net_salary: netSalary,
      absent_days: absentDays,
      absent_deduction: absentDeduction,
      status: 'DRAFT',
      
      sst_amount: sstAmount,
      pf_employee: pfEmployee,
      pf_employer: pfEmployer
    });

    totalGross = toNumber(add(totalGross, grossSalary));
    totalNet = toNumber(add(totalNet, netSalary));
    totalTax = toNumber(add(totalTax, taxAmount));
    totalSsf = toNumber(add(totalSsf, ssfEmployee));
    totalCit = toNumber(add(totalCit, citAmount));
  }

const run = await prisma.$transaction(async (tx) => {
    const payrollRun = await tx.payroll_runs.create({
      data: {
        tenant_id: Number(tenantId),
        period: month === 0 ? `${year}-00` : `${year}-${String(month).padStart(2, '0')}`,
        month,
        year,
        status: 'DRAFT',
        total_gross: totalGross,
        total_net: totalNet,
        total_tax: totalTax,
        total_ssf: totalSsf,
        total_cit: totalCit,
        employee_count: employees.length,
        generated_by: userId,
        notes: null
      }
    });

await tx.payslips.createMany({
      data: payslips.map(slip => ({ payroll_run_id: payrollRun.id, ...slip }))
    });

if (encashments.length > 0) {
      await tx.leave_settlements.updateMany({
        where: { id: { in: encashments.map(e => e.id) } },
        data: { payroll_run_id: payrollRun.id }
      });
    }

    return payrollRun;
  });

  logger.info(`Payroll run generated for ${month}/${year}, tenant ${tenantId}: ${employees.length} employees, gross=${totalGross}, net=${totalNet}`);
  return run;
}

async function listPayrollRuns(tenantId, page = 1, limit = 10) {
  const pageNum = Math.max(1, parseInt(page) || 1);
  const pageSize = Math.max(1, Math.min(100, parseInt(limit) || 10));
  
  const total = await prisma.payroll_runs.count({
    where: { tenant_id: Number(tenantId), is_active: true, is_deleted: false }
  });
  
  const runs = await prisma.payroll_runs.findMany({
    where: { tenant_id: Number(tenantId), is_active: true, is_deleted: false },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
    skip: (pageNum - 1) * pageSize,
    take: pageSize
  });
  
  const totalPages = Math.ceil(total / pageSize);
  
  return {
    data: runs,
    pagination: {
      page: pageNum,
      limit: pageSize,
      total,
      totalPages
    }
  };
}

async function getPayrollRunWithSlips(runId, tenantId, page = 1, limit = 50) {
  const pageNum = Math.max(1, parseInt(page) || 1);
  
  const pageSize = Math.max(1, Math.min(200, parseInt(limit) || 50));
  
  const run = await prisma.payroll_runs.findUnique({
    where: { id: Number(runId) }
  });
  if (!run) throw new NotFoundError('Payroll run not found');
  if (run.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');

const total = await prisma.payslips.count({
    where: { payroll_run_id: Number(runId) }
  });
  const totalPages = Math.ceil(total / pageSize);
  
  const payslips = await prisma.payslips.findMany({
    where: { payroll_run_id: Number(runId) },
    include: {
      employee: {

select: {
          id: true,
          basic_salary: true,
          bank_name: true,
          bank_account: true,
          ssf_number: true,
          cit_number: true,
          pan_number: true,
          users:      { select: { name: true } },
          department: { select: { name: true } },
          branch:     { select: { name: true } }
        }
      }
    },
    orderBy: { employee_id: 'asc' },
    skip: (pageNum - 1) * pageSize,
    take: pageSize
  });

  const settings = await getPayrollSettings(tenantId);
  const { tds_slabs } = settings;

  const runMonth = run.month;
  const runYear = run.year;
  let startDate, endDate;
  let daysInMonth = 30;
  const isBS = runYear > 2050;
  if (runMonth === 0) {
    if (isBS) {
      const NepaliDate = require('nepali-date-converter').default;
      startDate = new NepaliDate(runYear, 0, 1).toJsDate();
      let chaitraEnd = 30;
      for (let d = 32; d >= 28; d--) {
        try {
          const test = new NepaliDate(runYear, 11, d);
          if (test.getMonth() === 11 && test.getYear() === runYear) {
            chaitraEnd = d;
            break;
          }
        } catch { continue; }
      }
      endDate = new NepaliDate(runYear, 11, chaitraEnd).toJsDate();
      daysInMonth = 365;
    } else {
      startDate = new Date(runYear, 0, 1);
      endDate = new Date(runYear, 11, 31);
      daysInMonth = 365;
    }
  } else {
    if (isBS) {
      const NepaliDate = require('nepali-date-converter').default;
      const bsMonth = runMonth - 1;
      startDate = new NepaliDate(runYear, bsMonth, 1).toJsDate();
      let monthLength = 30;
      for (let d = 32; d >= 28; d--) {
        try {
          const test = new NepaliDate(runYear, bsMonth, d);
          if (test.getMonth() === bsMonth && test.getYear() === runYear) {
            monthLength = d;
            break;
          }
        } catch { continue; }
      }
      endDate = new NepaliDate(runYear, bsMonth, monthLength).toJsDate();
      daysInMonth = monthLength;
    } else {
      startDate = new Date(runYear, runMonth - 1, 1);
      endDate = new Date(runYear, runMonth, 0);
      daysInMonth = endDate.getDate();
    }
  }

  const employeeIds = payslips.map(s => s.employee_id);

  const attendanceCounts = await prisma.attendance.groupBy({
    by: ['employee_id'],
    where: {
      employee_id: { in: employeeIds },
      date: { gte: startDate, lte: endDate }
    },
    _count: { id: true }
  });
  const attendanceCountMap = {};
  for (const ac of attendanceCounts) {
    attendanceCountMap[ac.employee_id] = ac._count.id;
  }

  const approvedLeaves = await prisma.leave_requests.findMany({
    where: {
      employee_id: { in: employeeIds },
      status: 'APPROVED',
      start_date: { lte: endDate },
      end_date: { gte: startDate }
    },
    include: {
      leave_type: true
    }
  });

  const empAllowances = await prisma.employee_allowances.findMany({
    where: {
      employee_id: { in: employeeIds },
      is_active: true,
      created_at: { lte: endDate }
    },
    include: {
      allowance_type: true
    }
  });

  const mappedPayslips = [];
  for (const slip of payslips) {
    const name = slip.employee?.users?.name || '';
    const nameParts = name.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    const empWorkDays = await getEmployeeWorkDays(slip.employee_id, tenantId);
    let empTotalWorkingDays = 0;
    const curW = new Date(startDate);
    while (curW <= endDate) {
      if (empWorkDays.includes(curW.getDay())) empTotalWorkingDays++;
      curW.setDate(curW.getDate() + 1);
    }

    let approvedLeaveDays = 0;
    const empLeaves = approvedLeaves.filter(l => l.employee_id === slip.employee_id);
    for (const leave of empLeaves) {
      const leaveStart = new Date(leave.start_date) > startDate ? new Date(leave.start_date) : startDate;
      const leaveEnd = new Date(leave.end_date) < endDate ? new Date(leave.end_date) : endDate;
      let daysCount = 0;
      const curL = new Date(leaveStart);
      while (curL <= leaveEnd) {
        if (empWorkDays.includes(curL.getDay())) daysCount++;
        curL.setDate(curL.getDate() + 1);
      }
      if (leave.duration_type === 'HALF_DAY') daysCount = 0.5;
      approvedLeaveDays += daysCount;
    }

    const presentDays = attendanceCountMap[slip.employee_id] || 0;

    let festivalAllowance = 0;
    let regularAllowance = 0;
    const employeeAlls = empAllowances.filter(ea => ea.employee_id === slip.employee_id);

    for (const ea of employeeAlls) {
      if (!ea.allowance_type || ea.allowance_type.is_deleted) continue;

      if (ea.allowance_type.is_active === false) {
        const deactivationDate = new Date(ea.allowance_type.updated_at);
        const deactivationMonth = deactivationDate.getMonth() + 1;
        const deactivationYear = deactivationDate.getFullYear();
        if (runMonth !== 0) {
          if (runYear > deactivationYear || (runYear === deactivationYear && runMonth > deactivationMonth)) {
            continue;
          }
        } else {
          if (runYear > deactivationYear) continue;
        }
      }

      if (ea.is_recurring === false) {
        const createdDate = new Date(ea.created_at);
        const createdMonth = createdDate.getMonth() + 1;
        const createdYear = createdDate.getFullYear();
        if (runMonth === 0) {
          if (createdYear !== runYear) continue;
        } else {
          if (createdMonth !== runMonth || createdYear !== runYear) continue;
        }
      }

      let amt = 0;
      if (ea.allowance_type.is_percentage) {
        amt = toNumber(percentage(slip.basic_salary, Number(ea.amount), 2));
      } else {
        amt = Number(ea.amount) * (runMonth === 0 ? 12 : 1);
      }

      const isFestival = ea.allowance_type.name.toLowerCase().includes('festival') ||
                         ea.allowance_type.name.toLowerCase().includes('dashain');
      if (isFestival) {
        festivalAllowance += amt;
      } else {
        regularAllowance += amt;
      }
    }

    const hasSsf = slip.employee?.ssf_number && slip.employee.ssf_number.trim() !== '';
    let employeeTdsSlabs = tds_slabs;
    if (hasSsf) {
      employeeTdsSlabs = tds_slabs.map((slab, index) => {
        if (index === 0) {
          return { ...slab, rate: 0 };
        }
        return slab;
      });
    }

    const grossSalary = Number(slip.gross_salary);
    const ssfEmployee = Number(slip.ssf_employee);
    const pfEmployee = Number(slip.pf_employee || 0);
    const citAmount = Number(slip.cit_amount || 0);

    let taxableIncome;
    if (runMonth === 0) {
      taxableIncome = grossSalary - (ssfEmployee + pfEmployee + citAmount);
    } else {
      const annualGross = grossSalary * 12;
      const annualSSF = ssfEmployee * 12;
      const annualPF = pfEmployee * 12;
      const annualCIT = citAmount * 12;
      taxableIncome = annualGross - (annualSSF + annualPF + annualCIT);
    }
    taxableIncome = Math.max(0, taxableIncome);

    const slabTax = {};
    const sortedSlabs = [...employeeTdsSlabs].sort((a, b) => a.min - b.min);
    let remaining = taxableIncome;

    for (const slab of sortedSlabs) {
      const slabMax = slab.max === Infinity || slab.max === null ? Infinity : slab.max;
      const slabMin = slab.min;
      const slabWidth = slabMax === Infinity ? remaining : (slabMax - slabMin + 1);
      const taxableInSlab = Math.min(remaining, slabWidth);

      if (taxableInSlab > 0) {
        const annualTaxInSlab = taxableInSlab * (slab.rate / 100);
        slabTax[slab.rate] = runMonth === 0 ? annualTaxInSlab : (annualTaxInSlab / 12);
        remaining -= taxableInSlab;
      } else {
        slabTax[slab.rate] = 0;
      }
    }

    mappedPayslips.push({
      ...slip,
      basic_salary: Number(slip.employee?.basic_salary || slip.basic_salary) * (runMonth === 0 ? 12 : 1),
      work_days: empTotalWorkingDays,
      present_days: presentDays,
      leave_days: approvedLeaveDays,
      leave_encashment: Number(slip.leave_encashment || 0),
      festival: festivalAllowance,
      allowance: regularAllowance,
      sst_amount: Number(slip.sst_amount || 0),
      ssf_employee: Number(slip.ssf_employee || 0),
      pf_employee: Number(slip.pf_employee || 0),
      tax_breakdown: slabTax,
      employee: {
        ...slip.employee,
        first_name: firstName,
        last_name: lastName,
        pan_number: slip.employee?.pan_number || ''
      }
    });
  }

  return {
    run,
    payslips: mappedPayslips,
    pagination: {
      page: pageNum,
      limit: pageSize,
      total,
      totalPages
    }
  };
}

async function updatePayslip(payslipId, data, tenantId) {
  const slip = await prisma.payslips.findUnique({
    where: { id: Number(payslipId) },
    include: { payroll_run: { select: { tenant_id: true, status: true } } }
  });
  if (!slip) throw new NotFoundError('Payslip not found');
  if (slip.payroll_run.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');
  if (slip.payroll_run.status !== 'DRAFT') {
    throw new BadRequestError('Cannot modify payslips after payroll is finalized');
  }

  const updateData = {};
  const numericFields = ['basic_salary', 'allowances', 'leave_encashment', 'gross_salary', 'ssf_employee', 'ssf_employer', 'tax_amount', 'cit_amount', 'other_deductions', 'total_deductions', 'net_salary', 'absent_deduction'];
  for (const f of numericFields) {
    if (data[f] !== undefined) updateData[f] = Number(data[f]);
  }
  if (data.absent_days !== undefined) updateData.absent_days = Number(data.absent_days);
  if (data.override_notes !== undefined) updateData.override_notes = data.override_notes;
  updateData.is_manual_override = true;
  updateData.updated_at = new Date();

if (updateData.ssf_employee !== undefined || updateData.tax_amount !== undefined || updateData.cit_amount !== undefined || updateData.other_deductions !== undefined) {
    const ssf = updateData.ssf_employee ?? Number(slip.ssf_employee);
    const tax = updateData.tax_amount ?? Number(slip.tax_amount);
    const citAmt = updateData.cit_amount ?? Number(slip.cit_amount);
    const other = updateData.other_deductions ?? Number(slip.other_deductions);
    updateData.total_deductions = ssf + tax + citAmt + other;
    const gross = updateData.gross_salary ?? Number(slip.gross_salary);
    updateData.net_salary = gross - updateData.total_deductions;
  }

  return prisma.payslips.update({
    where: { id: Number(payslipId) },
    data: updateData,
    include: {
      employee: {
        include: {
          users: { select: { name: true } },
          department: { select: { name: true } }
        }
      }
    }
  });
}

async function finalizePayrollRun(runId, tenantId, userId) {
  const run = await prisma.payroll_runs.findUnique({ where: { id: Number(runId) } });
  if (!run) throw new NotFoundError('Payroll run not found');
  if (run.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');
  if (run.status !== 'DRAFT') throw new BadRequestError('Payroll run is already finalized');

const slips = await prisma.payslips.findMany({ where: { payroll_run_id: run.id } });
  const totalGross = slips.reduce((s, p) => s + Number(p.gross_salary), 0);
  const totalNet = slips.reduce((s, p) => s + Number(p.net_salary), 0);
  const totalTax = slips.reduce((s, p) => s + Number(p.tax_amount), 0);
  const totalSsf = slips.reduce((s, p) => s + Number(p.ssf_employee), 0);
  const totalCit = slips.reduce((s, p) => s + Number(p.cit_amount || 0), 0);

  return prisma.$transaction(async (tx) => {
    await tx.payslips.updateMany({
      where: { payroll_run_id: run.id },
      data: { status: 'FINALIZED' }
    });
    return tx.payroll_runs.update({
      where: { id: run.id },
      data: {
        status: 'FINALIZED',
        total_gross: Math.round(totalGross * 100) / 100,
        total_net: Math.round(totalNet * 100) / 100,
        total_tax: Math.round(totalTax * 100) / 100,
        total_ssf: Math.round(totalSsf * 100) / 100,
        total_cit: Math.round(totalCit * 100) / 100,
        finalized_by: userId,
        finalized_at: new Date(),
        updated_at: new Date()
      }
    });
  });
}

async function markPayrollPaid(runId, tenantId) {
  const run = await prisma.payroll_runs.findUnique({ where: { id: Number(runId) } });
  if (!run) throw new NotFoundError('Payroll run not found');
  if (run.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');
  if (run.status !== 'FINALIZED') throw new BadRequestError('Payroll must be finalized before marking as paid');

  return prisma.$transaction(async (tx) => {
    await tx.payslips.updateMany({
      where: { payroll_run_id: run.id },
      data: { status: 'PAID' }
    });
    return tx.payroll_runs.update({
      where: { id: run.id },
      data: { status: 'PAID', updated_at: new Date() }
    });
  });
}

async function terminatePayrollRun(runId, tenantId, userId) {
  const run = await prisma.payroll_runs.findUnique({ where: { id: Number(runId) } });
  if (!run) throw new NotFoundError('Payroll run not found');
  if (run.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');
  if (run.is_active === false) throw new BadRequestError('Payroll run is already terminated');

  return prisma.$transaction(async (tx) => {
    
    await tx.leave_settlements.updateMany({
      where: { payroll_run_id: run.id },
      data: { payroll_run_id: null }
    });

    return tx.payroll_runs.update({
      where: { id: Number(runId) },
      data: {
        is_active: false,
        terminated_by: userId,
        terminated_at: new Date(),
        updated_at: new Date()
      }
    });
  });
}

async function deletePayrollDraft(runId, tenantId, userId) {
  const run = await prisma.payroll_runs.findUnique({ where: { id: Number(runId) } });
  if (!run) throw new NotFoundError('Payroll run not found');
  if (run.tenant_id !== Number(tenantId)) throw new ForbiddenError('Access denied');
  if (run.status !== 'DRAFT') {
    throw new BadRequestError('Only draft payroll runs can be deleted');
  }

  return prisma.$transaction(async (tx) => {

await tx.leave_settlements.updateMany({
      where: { payroll_run_id: run.id },
      data: { payroll_run_id: null }
    });
    
    await tx.payroll_runs.update({
      where: { id: run.id },
      data: {
        is_deleted: true,
        deleted_by: userId,
        deleted_at: new Date(),
        updated_at: new Date()
      }
    });
    return { message: 'Payroll draft deleted successfully' };
  });
}

async function getMyPayslips(userId) {
  const employee = await employeeModel.findByUserId(userId);
  if (!employee) {
    return { payslips: [] };
  }

  const payslips = await prisma.payslips.findMany({
    where: {
      employee_id: employee.id,
      status: { in: ['FINALIZED', 'PAID'] }
    },
    include: {
      payroll_run: { select: { period: true, month: true, year: true, status: true } }
    },
    orderBy: [{ created_at: 'desc' }]
  });

  return { payslips };
}

module.exports = {
  getPayrollSettings,
  updatePayrollSettings,
  generatePayrollRun,
  listPayrollRuns,
  getPayrollRunWithSlips,
  updatePayslip,
  finalizePayrollRun,
  markPayrollPaid,
  terminatePayrollRun,
  deletePayrollDraft,
  getMyPayslips
};
