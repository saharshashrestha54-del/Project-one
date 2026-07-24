const prisma = require("../lib/prisma");

const userModel = {
  findByEmail: async (email) => {
    return await prisma.users.findUnique({
      where: { email },
      include: {
        user_branch_roles: true
      }
    });
  },

  create: async (name, email, hashedPassword, role, tenantId = null) => {
    return await prisma.users.create({
      data: {
        tenant_id: tenantId ? Number(tenantId) : null,
        name,
        email,
        password: hashedPassword,
        role: role || "EMPLOYEE",
        password_history: {
          set: [hashedPassword],
        },
      },
    });
  },

  findById: async (id) => {
    return await prisma.users.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        tenant_id: true,
        password_expires_at: true,
        is_active: true,
        token_version: true,
        date_format: true,
      },
    });
  },

findAuthState: async (id) => {
    return await prisma.users.findUnique({
      where: { id: Number(id) },
      select: {
        id: true,
        is_active: true,
        token_version: true,
        password_expires_at: true,
      },
    });
  },

bumpTokenVersion: async (id) => {
    return await prisma.users.update({
      where: { id: Number(id) },
      data: { token_version: { increment: 1 } },
      select: { id: true, token_version: true },
    });
  },

  updatePassword: async (id, hashedPassword, passwordHistory) => {
    const updatedHistory = [...passwordHistory, hashedPassword].slice(-5);
    return await prisma.users.update({
      where: { id },
      data: {
        password: hashedPassword,
        password_history: {
          set: updatedHistory,
        },
        password_expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), 
        
        token_version: { increment: 1 },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        date_format: true,
      },
    });
  },

  deactivate: async (id, tx = prisma) => {
    return await tx.users.update({
      where: { id },
      data: {
        is_active: false,
        
        token_version: { increment: 1 },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        is_active: true,
      },
    });
  },

  updatePreferences: async (id, dateFormat) => {
    return await prisma.users.update({
      where: { id },
      data: {
        date_format: dateFormat,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        tenant_id: true,
        date_format: true,
      },
    });
  },
};

module.exports = userModel;
