import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedOrganizationDemo } from "../src/lib/seed-org";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@opsora.app";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Demo user already exists:", email);
    return;
  }

  const passwordHash = await bcrypt.hash("demo1234", 10);
  const org = await prisma.organization.create({
    data: {
      name: "SecureVision CCTV Solutions",
      slug: "securevision",
      plan: "FREE",
      onboardingDone: true,
      users: {
        create: {
          email,
          name: "Arun Kumar",
          passwordHash,
          role: "owner",
        },
      },
    },
  });

  await seedOrganizationDemo(org.id, "SecureVision CCTV Solutions");
  console.log("Seeded demo account");
  console.log("  Email: demo@opsora.app");
  console.log("  Password: demo1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
