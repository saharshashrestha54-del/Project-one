const prisma = require('../lib/prisma')

const salaryModel = {
  create: async (data) => {
    const { employee_id, month, year, amount, tax_amount, deductions_amount, net_amount, notes } = data

    const newSalary = await prisma.salary_payments.create({
      data: {
        employee_id: Number(employee_id),
        month: Number(month),
        year: Number(year),
        amount: Number(amount),
        tax_amount: Number(tax_amount || 0),
        deductions_amount: Number(deductions_amount || 0),
        net_amount: Number(net_amount),
        notes: notes || null
      },
      include: {
        employees: {
          select: {
            department: true,
            position: true,
            users: {
              select: {
                name: true
              }
            }
          }
        }
      }
    })

    const employeeName = newSalary.employees?.users?.name || ''
    const nameParts = employeeName ? employeeName.split(' ') : ['', '']
    return {
      ...newSalary,
      first_name: nameParts[0] || '',
      last_name: nameParts.slice(1).join(' ') || '',
      department: newSalary.employees?.department,
      position: newSalary.employees?.position
    }
  },

  list: async (tenantId = null, { branchId, departmentId } = {}) => {
    const where = {}
    if (tenantId || branchId || departmentId) {
      where.employees = {}
      if (tenantId)     where.employees.tenant_id     = Number(tenantId)
      if (branchId)     where.employees.branch_id     = Number(branchId)
      if (departmentId) where.employees.department_id = Number(departmentId)
    }
    const list = await prisma.salary_payments.findMany({
      where,
      include: {
        employees: {
          select: {
            department: true,
            position: true,
            users: {
              select: {
                name: true
              }
            }
          }
        }
      },
      orderBy: [
        { year: 'desc' },
        { status: 'desc' },
        { month: 'desc' },
        { id: 'desc' }
      ]
    })

    return list.map(sp => {
      const employeeName = sp.employees?.users?.name || ''
      const nameParts = employeeName ? employeeName.split(' ') : ['', '']
      return {
        ...sp,
        first_name: nameParts[0] || '',
        last_name: nameParts.slice(1).join(' ') || '',
        department: sp.employees?.department,
        position: sp.employees?.position
      }
    })
  },

  listByEmployee: async (employeeId) => {
    return await prisma.salary_payments.findMany({
      where: { employee_id: Number(employeeId) },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
        { id: 'desc' }
      ]
    })
  },

  findById: async (id) => {
    return await prisma.salary_payments.findUnique({
      where: { id: Number(id) }
    })
  },

  update: async (id, data) => {
    const updateData = { ...data }
    if (data.month !== undefined) updateData.month = Number(data.month)
    if (data.year !== undefined) updateData.year = Number(data.year)
    if (data.amount !== undefined) updateData.amount = Number(data.amount)
    if (data.tax_amount !== undefined) updateData.tax_amount = Number(data.tax_amount)
    if (data.deductions_amount !== undefined) updateData.deductions_amount = Number(data.deductions_amount)
    if (data.net_amount !== undefined) updateData.net_amount = Number(data.net_amount)

    return await prisma.salary_payments.update({
      where: { id: Number(id) },
      data: updateData
    })
  },

  setStatus: async (id, status) => {
    const updatedSalary = await prisma.salary_payments.update({
      where: { id: Number(id) },
      data: {
        status,
        paid_at: status === 'PAID' ? new Date() : null
      },
      include: {
        employees: {
          select: {
            department: true,
            position: true,
            users: {
              select: {
                name: true
              }
            }
          }
        }
      }
    })

    const employeeName = updatedSalary.employees?.users?.name || ''
    const nameParts = employeeName ? employeeName.split(' ') : ['', '']
    return {
      ...updatedSalary,
      first_name: nameParts[0] || '',
      last_name: nameParts.slice(1).join(' ') || '',
      department: updatedSalary.employees?.department,
      position: updatedSalary.employees?.position
    }
  }
}

module.exports = salaryModel
