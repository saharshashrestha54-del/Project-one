const prisma = require('../lib/prisma')

const employeeModel = {
  create: async (data) => {
    const {
      user_id,
      tenant_id,
      branch_id,
      department_id,
      phone,
      position,
      basic_salary,
      bank_account,
      bank_name,
      join_date,
      date_of_birth,
      personal_email,
      personal_phone,
      nid_image,
      nagrikta_image,
      pan_image,
      driver_license_image,
      passport_image,
      profile_picture,
      emergency_contact_name,
      emergency_contact_phone,
      emergency_contact_relation,
      contract_type,
      contract_document,
      qualification_certificate,
      qualification_document,
      shift_id,
      custom_clock_in,
      custom_clock_out,
      ssf_number,
      voluntary_pf,
      cit_number,
      pan_number,
      cit_contribution_amount
    } = data
 
    return await prisma.employees.create({
      data: {
        user_id: user_id ? Number(user_id) : null,
        tenant_id: tenant_id ? Number(tenant_id) : null,
        branch_id: branch_id ? Number(branch_id) : null,
        department_id: department_id ? Number(department_id) : null,
        phone: phone || null,
        position,
        basic_salary: Number(basic_salary),
        bank_account: bank_account || null,
        bank_name: bank_name || null,
        join_date: new Date(join_date),
        date_of_birth: date_of_birth ? new Date(date_of_birth) : null,
        personal_email: personal_email || null,
        personal_phone: personal_phone || null,
        nid_image: nid_image || null,
        nagrikta_image: nagrikta_image || null,
        pan_image: pan_image || null,
        driver_license_image: driver_license_image || null,
        passport_image: passport_image || null,
        profile_picture: profile_picture || null,
        emergency_contact_name: emergency_contact_name || null,
        emergency_contact_phone: emergency_contact_phone || null,
        emergency_contact_relation: emergency_contact_relation || null,
        contract_type: contract_type || null,
        contract_document: contract_document || null,
        qualification_certificate: qualification_certificate || null,
        qualification_document: qualification_document || null,
        shift_id: shift_id ? Number(shift_id) : null,
        custom_clock_in: custom_clock_in || null,
        custom_clock_out: custom_clock_out || null,
        ssf_number: ssf_number || null,
        voluntary_pf: voluntary_pf !== undefined ? Boolean(voluntary_pf) : false,
        cit_number: cit_number || null,
        pan_number: pan_number || null,
        cit_contribution_amount: cit_contribution_amount !== undefined ? Number(cit_contribution_amount) : 0
      },
      include: {
        users: {
          select: {
            name: true,
            email: true
          }
        },
        department: true,
        branch: true,
        shift: true
      }
    }).then(e => {
      const name = e.users?.name || ''
      const nameParts = name ? name.split(' ') : ['', '']
      return {
        ...e,
        first_name: nameParts[0] || '',
        last_name: nameParts.slice(1).join(' ') || '',
        email: e.users?.email || '',
        department: e.department?.name || '',
        branch: e.branch?.name || ''
      }
    })
  },

  list: async (tenantId = null, { branchId, departmentId, page = 1, limit = 10 } = {}) => {
    const where = {}
    if (tenantId)      where.tenant_id     = Number(tenantId)
    if (branchId)      where.branch_id     = Number(branchId)
    if (departmentId)  where.department_id = Number(departmentId)
    
    const pageNum = Math.max(1, parseInt(page) || 1)
    const pageSize = Math.max(1, Math.min(100, parseInt(limit) || 10))
    
    const total = await prisma.employees.count({ where })
    const list = await prisma.employees.findMany({
      where,
      orderBy: {
        id: 'desc'
      },
      select: {
        id: true,
        tenant_id: true,
        branch_id: true,
        department_id: true,
        phone: true,
        position: true,
        basic_salary: true,
        bank_account: true,
        bank_name: true,
        is_active: true,
        join_date: true,
        date_of_birth: true,
        user_id: true,
        termination_date: true,
        termination_reason: true,
        personal_email: true,
        personal_phone: true,
        profile_picture: true,
        emergency_contact_name: true,
        emergency_contact_phone: true,
        emergency_contact_relation: true,
        contract_type: true,
        shift_id: true,
        custom_clock_in: true,
        custom_clock_out: true,
        ssf_number: true,
        voluntary_pf: true,
        cit_number: true,
        pan_number: true,
        cit_contribution_amount: true,
        users: {
          select: {
            name: true,
            email: true,
            role: true,
            is_active: true,
            user_branch_roles: true
          }
        },
        department: true,
        branch: true,
        shift: true
      },
      skip: (pageNum - 1) * pageSize,
      take: pageSize
    })

    const totalPages = Math.ceil(total / pageSize)

    return {
      data: list.map(e => {
        const name = e.users?.name || ''
        const nameParts = name ? name.split(' ') : ['', '']
        return {
          ...e,
          first_name: nameParts[0] || '',
          last_name: nameParts.slice(1).join(' ') || '',
          email: e.users?.email || '',
          role: e.users?.user_branch_roles?.[0]?.role || e.users?.role || null,
          user_is_active: e.users?.is_active ?? null,
          department: e.department?.name || '',
          branch: e.branch?.name || ''
        }
      }),
      pagination: {
        page: pageNum,
        limit: pageSize,
        total,
        totalPages
      }
    }
  },

  findById: async (id) => {
    const e = await prisma.employees.findUnique({
      where: { id: Number(id) },
      include: {
        users: {
          select: {
            name: true,
            email: true,
            role: true,
            is_active: true,
            user_branch_roles: true
          }
        },
        department: true,
        branch: true,
        shift: true
      }
    })

    if (!e) return null

    const name = e.users?.name || ''
    const nameParts = name ? name.split(' ') : ['', '']
    return {
      ...e,
      first_name: nameParts[0] || '',
      last_name: nameParts.slice(1).join(' ') || '',
      email: e.users?.email || '',
      role: e.users?.user_branch_roles?.[0]?.role || e.users?.role || null,
      user_is_active: e.users?.is_active ?? null,
      department: e.department?.name || '',
      branch: e.branch?.name || ''
    }
  },

  findByUserId: async (userId) => {
    const e = await prisma.employees.findUnique({
      where: { user_id: Number(userId) },
      include: {
        users: {
          select: {
            name: true,
            email: true
          }
        },
        department: true,
        branch: true,
        shift: true
      }
    })
    if (!e) return null
    const name = e.users?.name || ''
    const nameParts = name ? name.split(' ') : ['', '']
    return {
      ...e,
      first_name: nameParts[0] || '',
      last_name: nameParts.slice(1).join(' ') || '',
      email: e.users?.email || '',
      department: e.department?.name || '',
      branch: e.branch?.name || ''
    }
  },

  listActive: async (tenantId = null, { branchId, departmentId, page = 1, limit = 10 } = {}) => {
    const where = { is_active: true }
    if (tenantId)     where.tenant_id     = Number(tenantId)
    if (branchId)     where.branch_id     = Number(branchId)
    if (departmentId) where.department_id = Number(departmentId)
    
    const pageNum = Math.max(1, parseInt(page) || 1)
    const pageSize = Math.max(1, Math.min(100, parseInt(limit) || 10))
    
    const total = await prisma.employees.count({ where })
    const list = await prisma.employees.findMany({
      where,
      select: {
        id: true,
        position: true,
        users: {
          select: {
            name: true
          }
        },
        department: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        users: {
          name: 'asc'
        }
      },
      skip: (pageNum - 1) * pageSize,
      take: pageSize
    })
    
    const totalPages = Math.ceil(total / pageSize)
    
    return {
      data: list.map(e => {
        const name = e.users?.name || ''
        const nameParts = name ? name.split(' ') : ['', '']
        return {
          id: e.id,
          first_name: nameParts[0] || '',
          last_name: nameParts.slice(1).join(' ') || '',
          department: e.department?.name || '',
          position: e.position
        }
      }),
      pagination: {
        page: pageNum,
        limit: pageSize,
        total,
        totalPages
      }
    }
  },

  update: async (id, data) => {
    const updateData = { ...data }
    
    if (data.shift_id !== undefined) {
      updateData.shift_id = data.shift_id ? Number(data.shift_id) : null
    }

const userFields = {}
    if (data.first_name !== undefined || data.last_name !== undefined) {
      const current = await prisma.employees.findUnique({
        where: { id: Number(id) },
        include: { users: true }
      })
      if (current && current.users) {
        const currentName = current.users.name || ''
        let currentFirst = currentName.split(' ')[0] || ''
        let currentLast = currentName.split(' ').slice(1).join(' ') || ''
        
        const nextFirst = data.first_name !== undefined ? data.first_name : currentFirst
        const nextLast = data.last_name !== undefined ? data.last_name : currentLast
        userFields.name = `${nextFirst} ${nextLast}`.trim()
      }
    }
    if (data.email !== undefined) {
      userFields.email = data.email
    }
    if (data.role !== undefined) {
      userFields.role = data.role
    }
    
    delete updateData.first_name
    delete updateData.last_name
    delete updateData.email
    delete updateData.role
    delete updateData.user_is_active
    delete updateData.branch
    delete updateData.department
    delete updateData.shift
    delete updateData.users
    delete updateData.id
    delete updateData.user_id
    delete updateData.tenant_id
    delete updateData.created_at
    delete updateData.updated_at

    if (data.basic_salary !== undefined) {
      updateData.basic_salary = Number(data.basic_salary)
    }
    if (data.cit_contribution_amount !== undefined) {
      updateData.cit_contribution_amount = Number(data.cit_contribution_amount)
    }
    if (data.join_date !== undefined) {
      updateData.join_date = new Date(data.join_date)
    }
    if (data.date_of_birth !== undefined) {
      updateData.date_of_birth = data.date_of_birth ? new Date(data.date_of_birth) : null
    }
    if (data.voluntary_pf !== undefined) {
      updateData.voluntary_pf = Boolean(data.voluntary_pf)
    }

if (data.department_id !== undefined) {
      updateData.department_id = Number(data.department_id)
    }

    if (data.custom_clock_in !== undefined) {
      updateData.custom_clock_in = data.custom_clock_in || null
    }
    if (data.custom_clock_out !== undefined) {
      updateData.custom_clock_out = data.custom_clock_out || null
    }

    const updated = await prisma.employees.update({
      where: { id: Number(id) },
      data: updateData,
      include: {
        users: {
          select: {
            name: true,
            email: true,
            role: true,
            is_active: true,
            user_branch_roles: true
          }
        },
        department: true,
        branch: true,
        shift: true
      }
    })

    if (Object.keys(userFields).length > 0 && updated.user_id) {
      const updatedUser = await prisma.users.update({
        where: { id: updated.user_id },
        data: userFields
      })
      updated.users.name = updatedUser.name
      updated.users.email = updatedUser.email
      updated.users.role = updatedUser.role
    }

    if (data.role !== undefined) {
      const current = await prisma.employees.findUnique({
        where: { id: Number(id) }
      })
      if (current && current.user_id) {
        const existingRole = await prisma.user_branch_roles.findFirst({
          where: { user_id: current.user_id }
        })
        const branchId = data.branch_id !== undefined ? Number(data.branch_id) : current.branch_id
        const departmentId = data.department_id !== undefined ? Number(data.department_id) : current.department_id

        if (existingRole) {
          const updatedRole = await prisma.user_branch_roles.update({
            where: { id: existingRole.id },
            data: {
              branch_id: branchId,
              department_id: data.role === 'DEPARTMENT_HEAD' ? departmentId : null,
              role: data.role
            }
          })
          if (updated.users) {
            updated.users.user_branch_roles = [updatedRole]
          }
        } else {
          const newRole = await prisma.user_branch_roles.create({
            data: {
              user_id: current.user_id,
              branch_id: branchId,
              department_id: data.role === 'DEPARTMENT_HEAD' ? departmentId : null,
              role: data.role
            }
          })
          if (updated.users) {
            updated.users.user_branch_roles = [newRole]
          }
        }
      }
    }

    const name = updated.users?.name || ''
    return {
      ...updated,
      first_name: name.split(' ')[0] || '',
      last_name: name.split(' ').slice(1).join(' ') || '',
      email: updated.users?.email || '',
      role: updated.users?.user_branch_roles?.[0]?.role || updated.users?.role || null,
      user_is_active: updated.users?.is_active ?? null,
      department: updated.department?.name || '',
      branch: updated.branch?.name || ''
    }
  },

  terminate: async (id, termination_reason, termination_date = null, tx = prisma) => {
    const updated = await tx.employees.update({
      where: { id: Number(id) },
      data: {
        is_active: false,
        termination_date: termination_date ? new Date(termination_date) : new Date(),
        termination_reason: termination_reason || null
      },
      include: {
        users: {
          select: {
            name: true,
            email: true
          }
        },
        department: true,
        branch: true,
        shift: true
      }
    })
    const name = updated.users?.name || ''
    return {
      ...updated,
      first_name: name.split(' ')[0] || '',
      last_name: name.split(' ').slice(1).join(' ') || '',
      email: updated.users?.email || '',
      department: updated.department?.name || '',
      branch: updated.branch?.name || ''
    }
  },

  getStructureByTenant: async (tenantId) => {
    return await prisma.branches.findMany({
      where: { tenant_id: Number(tenantId) },
      include: {
        departments: true
      }
    })
  }
}

module.exports = employeeModel
