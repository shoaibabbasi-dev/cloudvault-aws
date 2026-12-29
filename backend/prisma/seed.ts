import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Checking database connection...');
  await prisma.$connect();

  const demoEmail = 'demo@cloudvault.local';
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });

  if (!existing) {
    const passwordHash = await bcrypt.hash('DemoPass123!', 10);
    const user = await prisma.user.create({
      data: {
        name: 'Aisha Khan',
        email: demoEmail,
        passwordHash,
      },
    });

    await prisma.folder.createMany({
      data: [
        { userId: user.id, folderName: 'University Notes' },
        { userId: user.id, folderName: 'Projects' },
        { userId: user.id, folderName: 'Images' },
      ],
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'ACCOUNT_CREATED',
        description: 'Demo account initialized with starter folders',
      },
    });

    console.log(`Seeded demo user: ${demoEmail} / DemoPass123!`);
  } else {
    console.log(`Demo user already exists: ${demoEmail}`);
  }
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
