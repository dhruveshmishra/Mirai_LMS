import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // 1. Seed Colleges
  const defaultColleges = [
    { name: 'HI University', slug: 'HI', status: 'ACTIVE' },
    { name: 'Stanford University', slug: 'STANFORD', status: 'ACTIVE' },
    { name: 'GH University', slug: 'GH', status: 'ACTIVE' }
  ];

  for (const col of defaultColleges) {
    const college = await prisma.college.upsert({
      where: { slug: col.slug },
      update: { name: col.name, status: col.status as any },
      create: { name: col.name, slug: col.slug, status: col.status as any }
    });
    console.log(`✅ Upserted college: ${college.name} (Code: ${college.slug})`);
  }

  // 2. Seed Super Admin
  const email = process.env.SUPER_ADMIN_EMAIL || 'admin@alegonexus.com';
  const password = process.env.SUPER_ADMIN_PASSWORD || 'supersecret';

  const existingAdmin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' },
  });

  if (existingAdmin) {
    console.log('✅ SUPER_ADMIN already exists.');
  } else {
    const passwordHash = await bcrypt.hash(password, 12);

    const superAdmin = await prisma.user.create({
      data: {
        email,
        name: 'Super Admin',
        passwordHash,
        role: 'SUPER_ADMIN',
        collegeId: null, // Bypasses tenant scoping
      },
    });

    console.log('✅ Created initial SUPER_ADMIN:');
    console.log(`Email: ${superAdmin.email}`);
    console.log(`Password: ${password}`);
  }
}

main()
  .catch((e) => {
    console.error('❌ Failed to seed database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
