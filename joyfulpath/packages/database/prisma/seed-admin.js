// Production-safe bootstrap: creates (or leaves alone) the first admin account.
// Required env: DATABASE_URL, SEED_ADMIN_USERNAME, SEED_ADMIN_PASSWORD
// Optional env: SEED_ADMIN_EMAIL, SEED_ADMIN_FIRST_NAME, SEED_ADMIN_LAST_NAME, SEED_ADMIN_ROLE (admin|priest)
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { seedReferenceData } = require('./reference-data');

async function main() {
  const username = process.env.SEED_ADMIN_USERNAME;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const role = process.env.SEED_ADMIN_ROLE || 'admin';

  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  if (!username || !password) {
    throw new Error('Set SEED_ADMIN_USERNAME and SEED_ADMIN_PASSWORD to create the first admin');
  }
  if (password.length < 12) throw new Error('SEED_ADMIN_PASSWORD must be at least 12 characters');
  if (!['admin', 'priest'].includes(role)) throw new Error('SEED_ADMIN_ROLE must be admin or priest');

  const prisma = new PrismaClient();
  try {
    // Reference data the app needs in every environment (not demo data).
    await seedReferenceData(prisma);

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      console.log(`User "${username}" already exists; nothing changed.`);
      return;
    }
    const firstName = process.env.SEED_ADMIN_FIRST_NAME || 'Admin';
    const lastName = process.env.SEED_ADMIN_LAST_NAME || 'User';
    await prisma.user.create({
      data: {
        username,
        email: process.env.SEED_ADMIN_EMAIL || null,
        passwordHash: bcrypt.hashSync(password, 12),
        firstName,
        lastName,
        displayName: `${firstName} ${lastName}`,
        role,
        accountStatus: 'active',
        isActive: true,
        isProfileComplete: true,
        forcePasswordChange: true,
      },
    });
    console.log(`Created ${role} "${username}". They must change the password at first login.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
