const prisma = require("../lib/prisma");

const systemSettingsModel = {
  getSetting: async (key) => {
    const setting = await prisma.system_settings.findUnique({
      where: { key },
    });
    return setting ? setting.value : null;
  },

  setSetting: async (key, value) => {
    return await prisma.system_settings.upsert({
      where: { key },
      update: { value, updated_at: new Date() },
      create: { key, value },
    });
  },
};

module.exports = systemSettingsModel;
