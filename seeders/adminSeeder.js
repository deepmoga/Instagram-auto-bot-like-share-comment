require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, connectWithRetry } = require('../src/config/database');
const { Admin } = require('../src/models');

const SALT_ROUNDS = 12;
const SUPERADMIN_EMAIL = 'admin@commentbot.com';
const SUPERADMIN_PASSWORD = 'Admin@123';

async function seedAdmin() {
  try {
    await connectWithRetry(3, 5000);
    await sequelize.sync();

    const existing = await Admin.findOne({ where: { email: SUPERADMIN_EMAIL } });
    if (existing) {
      console.log(`Superadmin already exists: ${SUPERADMIN_EMAIL}`);
      process.exit(0);
    }

    const password_hash = await bcrypt.hash(SUPERADMIN_PASSWORD, SALT_ROUNDS);

    await Admin.create({
      email: SUPERADMIN_EMAIL,
      password_hash,
      role: 'superadmin',
    });

    console.log('Superadmin created successfully:');
    console.log(`  Email:    ${SUPERADMIN_EMAIL}`);
    console.log(`  Password: ${SUPERADMIN_PASSWORD}`);
    process.exit(0);
  } catch (error) {
    console.error(`Failed to seed superadmin: ${error.message}`);
    process.exit(1);
  }
}

seedAdmin();
