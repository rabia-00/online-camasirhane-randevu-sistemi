"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import {
  createMachineSchema,
  type MachineActionState,
  updateMachineSchema,
} from "@/lib/machine-schemas";
import { prisma } from "@/lib/prisma";

function getFormValue(formData: FormData, key: string) {
  return formData.get(key);
}

async function requireAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }
}

function refreshInventory() {
  revalidatePath("/admin");
  revalidatePath("/machines");
}

function getDuplicateMachineError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function createMachineAction(
  _previousState: MachineActionState,
  formData: FormData,
): Promise<MachineActionState> {
  await requireAdmin();

  const parsed = createMachineSchema.safeParse({
    code: getFormValue(formData, "code"),
    name: getFormValue(formData, "name"),
    type: getFormValue(formData, "type"),
    capacityKg: getFormValue(formData, "capacityKg"),
    durationMinutes: getFormValue(formData, "durationMinutes"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Makine bilgilerini kontrol edin.",
    };
  }

  try {
    await prisma.machine.create({ data: parsed.data });
  } catch (error) {
    if (getDuplicateMachineError(error)) {
      return { error: "Bu makine kodu zaten kullanılıyor." };
    }
    throw error;
  }

  refreshInventory();
  return { success: "Makine envantere eklendi." };
}

export async function updateMachineAction(
  _previousState: MachineActionState,
  formData: FormData,
): Promise<MachineActionState> {
  await requireAdmin();

  const parsed = updateMachineSchema.safeParse({
    id: getFormValue(formData, "id"),
    code: getFormValue(formData, "code"),
    name: getFormValue(formData, "name"),
    type: getFormValue(formData, "type"),
    capacityKg: getFormValue(formData, "capacityKg"),
    durationMinutes: getFormValue(formData, "durationMinutes"),
    status: getFormValue(formData, "status"),
    maintenanceStart: getFormValue(formData, "maintenanceStart"),
    maintenanceEnd: getFormValue(formData, "maintenanceEnd"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Makine bilgilerini kontrol edin.",
    };
  }

  const { id, maintenanceStart, maintenanceEnd, ...machineData } = parsed.data;

  try {
    const reservations = await prisma.$transaction(async (transaction) => {
      await transaction.machine.update({
        where: { id },
        data: machineData,
      });

      if (
        machineData.status !== "MAINTENANCE" ||
        !maintenanceStart ||
        !maintenanceEnd
      ) {
        return [];
      }

      return transaction.reservation.findMany({
        where: {
          machineId: id,
          status: "CONFIRMED",
          startTime: { lt: maintenanceEnd },
          endTime: { gt: maintenanceStart },
        },
        select: {
          id: true,
          startTime: true,
          endTime: true,
          user: { select: { fullName: true } },
        },
        orderBy: { startTime: "asc" },
      });
    });

    refreshInventory();
    return {
      success: "Makine bilgileri güncellendi.",
      reservations: reservations.map((reservation) => ({
        id: reservation.id,
        userName: reservation.user.fullName,
        startTime: reservation.startTime.toISOString(),
        endTime: reservation.endTime.toISOString(),
      })),
    };
  } catch (error) {
    if (getDuplicateMachineError(error)) {
      return { error: "Bu makine kodu başka bir makinede kullanılıyor." };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { error: "Güncellenecek makine bulunamadı." };
    }
    throw error;
  }
}

export async function deleteMachineAction(
  _previousState: MachineActionState,
  formData: FormData,
): Promise<MachineActionState> {
  await requireAdmin();
  const id = getFormValue(formData, "id");
  if (typeof id !== "string" || id.length === 0) {
    return { error: "Silinecek makine bilgisi geçersiz." };
  }

  const reservationCount = await prisma.reservation.count({
    where: { machineId: id },
  });
  if (reservationCount > 0) {
    return {
      error:
        "Bu makineye bağlı randevular bulunduğu için silinemez. Randevu geçmişini korumak için makineyi pasif duruma alın.",
    };
  }

  try {
    await prisma.machine.delete({ where: { id } });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { error: "Silinecek makine bulunamadı." };
    }
    throw error;
  }

  refreshInventory();
  return { success: "Makine envanterden silindi." };
}
