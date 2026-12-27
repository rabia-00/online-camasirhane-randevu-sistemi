import {
  PrismaClient,
  Role,
  MachineType,
  MachineStatus,
  UserStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("Admin!2026", 10);
  const residentPassword = await bcrypt.hash("Sakin!2026", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@camasirhane.local" },
    update: {
      fullName: "Sistem Yoneticisi",
      passwordHash: adminPassword,
      blockNumber: "A",
      apartmentNumber: "1",
      role: Role.ADMIN,
      status: UserStatus.APPROVED,
      isActive: true,
      weeklyQuota: 7,
    },
    create: {
      fullName: "Sistem Yoneticisi",
      email: "admin@camasirhane.local",
      passwordHash: adminPassword,
      blockNumber: "A",
      apartmentNumber: "1",
      role: Role.ADMIN,
      status: UserStatus.APPROVED,
      weeklyQuota: 7,
    },
  });

  const resident = await prisma.user.upsert({
    where: { email: "sakin@camasirhane.local" },
    update: {
      fullName: "Ornek Sakin",
      passwordHash: residentPassword,
      blockNumber: "B",
      apartmentNumber: "12",
      role: Role.RESIDENT,
      status: UserStatus.APPROVED,
      isActive: true,
      weeklyQuota: 2,
    },
    create: {
      fullName: "Ornek Sakin",
      email: "sakin@camasirhane.local",
      passwordHash: residentPassword,
      blockNumber: "B",
      apartmentNumber: "12",
      role: Role.RESIDENT,
      status: UserStatus.APPROVED,
      weeklyQuota: 2,
    },
  });

  const machines = [
    {
      code: "YIKAMA-01",
      name: "Yikama Makinesi 1",
      type: MachineType.WASHER,
      capacityKg: 8,
      durationMinutes: 60,
      status: MachineStatus.ACTIVE,
    },
    {
      code: "YIKAMA-02",
      name: "Yikama Makinesi 2",
      type: MachineType.WASHER,
      capacityKg: 10,
      durationMinutes: 60,
      status: MachineStatus.ACTIVE,
    },
    {
      code: "KURUTMA-01",
      name: "Kurutma Makinesi 1",
      type: MachineType.DRYER,
      capacityKg: 8,
      durationMinutes: 60,
      status: MachineStatus.ACTIVE,
    },
  ];

  for (const machine of machines) {
    await prisma.machine.upsert({
      where: { code: machine.code },
      update: machine,
      create: machine,
    });
  }

  console.log(
    `Seed tamamlandi: ${admin.email}, ${resident.email}, ${machines.length} makine`,
  );
}

main()
  .catch((error) => {
    console.error("Seed verileri yuklenemedi:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
