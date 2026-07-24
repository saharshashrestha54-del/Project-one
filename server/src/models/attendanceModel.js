const prisma = require('../lib/prisma')

const getTodayStr = () => {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date())
}

const attendanceModel = {
  findTodayRecord: async (employeeId) => {
    const todayStr = getTodayStr()
    return await prisma.attendance.findFirst({
      where: {
        employee_id: Number(employeeId),
        date: new Date(todayStr)
      }
    })
  },

  clockIn: async (employeeId) => {
    const todayStr = getTodayStr()
    return await prisma.attendance.create({
      data: {
        employee_id: Number(employeeId),
        clock_in: new Date(),
        date: new Date(todayStr)
      }
    })
  },

  clockOut: async (id, clockOutTime, hoursWorked) => {
    return await prisma.attendance.update({
      where: { id: Number(id) },
      data: {
        clock_out: clockOutTime,
        hours_worked: hoursWorked
      }
    })
  },

  autoClockOut: async (id, clockOutTime, hoursWorked) => {
    return await prisma.attendance.update({
      where: { id: Number(id) },
      data: {
        clock_out: clockOutTime,
        hours_worked: hoursWorked,
        auto_clocked_out: true
      }
    })
  },

  getTodayRecords: async (tenantId, dateStr = null) => {
    const todayStr = dateStr || getTodayStr()
    const today = new Date(todayStr)

    const whereClause = { date: today }
    if (tenantId) {
      whereClause.employee = { tenant_id: Number(tenantId) }
    }

    return await prisma.attendance.findMany({
      where: whereClause,
      include: {
        employee: {
          include: {
            users: { select: { name: true, email: true } },
            department: { select: { name: true } },
            branch: { select: { name: true } }
          }
        }
      },
      orderBy: { clock_in: 'asc' }
    })
  },

  getAllEmployeesForOverview: async (tenantId) => {
    return await prisma.employees.findMany({
      where: {
        is_active: true,
        ...(tenantId ? { tenant_id: Number(tenantId) } : {})
      },
      include: {
        users: { select: { name: true, email: true } },
        department: { select: { name: true } },
        branch: { select: { name: true } }
      }
    })
  },

  getAttendanceHistory: async (employeeId, startDate, endDate, skip, take) => {
    const whereClause = {
      employee_id: Number(employeeId)
    }

    if (startDate || endDate) {
      whereClause.date = {}
      if (startDate) {
        whereClause.date.gte = new Date(startDate)
      }
      if (endDate) {
        whereClause.date.lte = new Date(endDate)
      }
    }

    const [records, total] = await prisma.$transaction([
      prisma.attendance.findMany({
        where: whereClause,
        orderBy: {
          date: 'desc'
        },
        skip: skip !== undefined ? Number(skip) : undefined,
        take: take !== undefined ? Number(take) : undefined
      }),
      prisma.attendance.count({
        where: whereClause
      })
    ])

    return { records, total }
  },

  upsertRecord: async (employeeId, date, data) => {
    const todayStr = new Date(date).toLocaleDateString('en-CA')
    const parsedDate = new Date(todayStr)
    return await prisma.attendance.upsert({
      where: {
        employee_id_date: {
          employee_id: Number(employeeId),
          date: parsedDate
        }
      },
      update: data,
      create: {
        employee_id: Number(employeeId),
        date: parsedDate,
        ...data
      }
    })
  },

  deleteRecord: async (employeeId, date) => {
    const todayStr = new Date(date).toLocaleDateString('en-CA')
    const parsedDate = new Date(todayStr)
    return await prisma.attendance.deleteMany({
      where: {
        employee_id: Number(employeeId),
        date: parsedDate
      }
    })
  },

  getRecordsInRange: async (employeeIds, startDate, endDate) => {
    const start = new Date(startDate)
    start.setUTCHours(0, 0, 0, 0)
    const end = new Date(endDate)
    end.setUTCHours(23, 59, 59, 999)
    return await prisma.attendance.findMany({
      where: {
        employee_id: { in: employeeIds.map(Number) },
        date: {
          gte: start,
          lte: end
        }
      }
    })
  },

findOpenRecordsForToday: async () => {
    const todayStr = getTodayStr()
    return await prisma.attendance.findMany({
      where: {
        date: new Date(todayStr),
        clock_out: null
      },
      include: {
        employee: {
          select: {
            id: true,
            tenant_id: true,
            custom_clock_out: true,
            shift: {
              select: { end_time: true }
            }
          }
        }
      }
    })
  },

  findOpenRecords: async () => {
    return await prisma.attendance.findMany({
      where: {
        clock_out: null
      },
      include: {
        employee: {
          select: {
            id: true,
            tenant_id: true,
            custom_clock_out: true,
            shift: {
              select: { end_time: true }
            }
          }
        }
      }
    })
  }
}

module.exports = attendanceModel
