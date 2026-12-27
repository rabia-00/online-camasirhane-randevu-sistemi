"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { roomChangeRequestSchema } from "@/lib/account-management-schemas";
import {
  countApprovedRoomUsers,
  lockRoomCapacity,
  MAX_USERS_PER_ROOM,
} from "@/lib/room-capacity";
import { prisma } from "@/lib/prisma";

export type AccountActionState = {
  error?: string;
  success?: string;
};

async function requireAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }
  return session.user;
}

function refreshAccountPages() {
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/room-change-requests");
  revalidatePath("/dashboard");
  revalidatePath("/reservations");
}

export async function reviewUserStatusAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const admin = await requireAdmin();
  const userId = formData.get("userId");
  const decision = formData.get("decision");
  if (
    typeof userId !== "string" ||
    userId.length === 0 ||
    (decision !== "APPROVED" && decision !== "REJECTED")
  ) {
    return { error: "Kullanıcı onay bilgisi geçersiz." };
  }

  const result = await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE
    `;
    const user = await transaction.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        blockNumber: true,
        apartmentNumber: true,
      },
    });
    if (!user || user.status !== "PENDING" || user.role !== "RESIDENT") {
      return "not-pending" as const;
    }

    if (decision === "APPROVED") {
      await lockRoomCapacity(
        transaction,
        user.blockNumber,
        user.apartmentNumber,
      );
      const approvedUsers = await countApprovedRoomUsers(
        transaction,
        user.blockNumber,
        user.apartmentNumber,
      );
      if (approvedUsers >= MAX_USERS_PER_ROOM) {
        return "full" as const;
      }
    }

    await transaction.user.update({
      where: { id: user.id },
      data: {
        status: decision,
        isActive: decision === "APPROVED",
      },
    });
    await transaction.auditLog.create({
      data: {
        userId: admin.id,
        email: user.email,
        action: "account:status-review",
        result: decision,
      },
    });
    return "updated" as const;
  });

  if (result === "full") {
    return {
      error: `Bu odada onaylı kullanıcı kontenjanı dolu (en fazla ${MAX_USERS_PER_ROOM} kişi).`,
    };
  }
  if (result === "not-pending") {
    return { error: "Bekleyen kullanıcı bulunamadı veya daha önce işlendi." };
  }

  refreshAccountPages();
  return {
    success:
      decision === "APPROVED"
        ? "Kullanıcı onaylandı."
        : "Kullanıcı reddedildi.",
  };
}

export async function submitRoomChangeRequestAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const parsed = roomChangeRequestSchema.safeParse({
    blockNumber: formData.get("blockNumber"),
    apartmentNumber: formData.get("apartmentNumber"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Oda bilgilerini kontrol edin.",
    };
  }

  const result = await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT "id" FROM "User" WHERE "id" = ${session.user.id} FOR UPDATE
    `;
    const user = await transaction.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        status: true,
        role: true,
        isActive: true,
        blockNumber: true,
        apartmentNumber: true,
        roomChangeRequests: {
          where: { status: "PENDING" },
          select: { id: true },
          take: 1,
        },
      },
    });
    if (
      !user ||
      user.status !== "APPROVED" ||
      user.role !== "RESIDENT" ||
      !user.isActive ||
      !user.blockNumber.trim() ||
      !user.apartmentNumber.trim()
    ) {
      await transaction.auditLog.create({
        data: {
          userId: user?.id,
          email: session.user.email,
          action: "account:room-change-request",
          result: "FORBIDDEN",
        },
      });
      return "not-approved" as const;
    }
    if (user.roomChangeRequests.length > 0) {
      return "pending-request" as const;
    }
    if (
      user.blockNumber.toLowerCase() ===
        parsed.data.blockNumber.toLowerCase() &&
      user.apartmentNumber.toLowerCase() ===
        parsed.data.apartmentNumber.toLowerCase()
    ) {
      return "same-room" as const;
    }

    await lockRoomCapacity(
      transaction,
      parsed.data.blockNumber,
      parsed.data.apartmentNumber,
    );
    const approvedUsers = await countApprovedRoomUsers(
      transaction,
      parsed.data.blockNumber,
      parsed.data.apartmentNumber,
    );
    if (approvedUsers >= MAX_USERS_PER_ROOM) {
      return "full" as const;
    }

    await transaction.roomChangeRequest.create({
      data: {
        userId: user.id,
        oldBlock: user.blockNumber,
        oldRoom: user.apartmentNumber,
        newBlock: parsed.data.blockNumber,
        newRoom: parsed.data.apartmentNumber,
      },
    });
    return "created" as const;
  });

  if (result === "not-approved") {
    return { error: "Oda değişikliği için hesabınız onaylanmış olmalıdır." };
  }
  if (result === "pending-request") {
    return { error: "Zaten bekleyen bir oda değişikliği talebiniz var." };
  }
  if (result === "same-room") {
    return { error: "Yeni oda, mevcut odanızla aynı." };
  }
  if (result === "full") {
    return {
      error: `Bu oda dolu (${MAX_USERS_PER_ROOM}/${MAX_USERS_PER_ROOM}). Başka bir oda seçin.`,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/admin");
  revalidatePath("/admin/room-change-requests");
  return { success: "Oda değişikliği talebiniz yönetime iletildi." };
}

export async function reviewRoomChangeRequestAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const admin = await requireAdmin();
  const requestId = formData.get("requestId");
  const decision = formData.get("decision");
  if (
    typeof requestId !== "string" ||
    requestId.length === 0 ||
    (decision !== "APPROVED" && decision !== "REJECTED")
  ) {
    return { error: "Oda değişikliği onay bilgisi geçersiz." };
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT "id" FROM "RoomChangeRequest"
        WHERE "id" = ${requestId}
        FOR UPDATE
      `;
      const request = await transaction.roomChangeRequest.findUnique({
        where: { id: requestId },
        select: {
          id: true,
          userId: true,
          status: true,
          newBlock: true,
          newRoom: true,
        },
      });
      if (!request || request.status !== "PENDING") {
        return "not-pending" as const;
      }

      await transaction.$queryRaw`
        SELECT "id" FROM "User" WHERE "id" = ${request.userId} FOR UPDATE
      `;
      const user = await transaction.user.findUnique({
        where: { id: request.userId },
        select: { id: true, email: true, status: true, isActive: true },
      });
      if (!user) {
        return "not-approved" as const;
      }

      if (decision === "APPROVED") {
        if (user.status !== "APPROVED" || !user.isActive) {
          return "not-approved" as const;
        }
        await lockRoomCapacity(transaction, request.newBlock, request.newRoom);
        const approvedUsers = await countApprovedRoomUsers(
          transaction,
          request.newBlock,
          request.newRoom,
          user.id,
        );
        if (approvedUsers >= MAX_USERS_PER_ROOM) {
          return "full" as const;
        }

        await transaction.user.update({
          where: { id: user.id },
          data: {
            blockNumber: request.newBlock,
            apartmentNumber: request.newRoom,
          },
        });
      }

      await transaction.roomChangeRequest.update({
        where: { id: request.id },
        data: { status: decision },
      });
      await transaction.auditLog.create({
        data: {
          userId: admin.id,
          email: user.email,
          action: "account:room-change-review",
          result: decision,
        },
      });
      return "updated" as const;
    });

    if (result === "full") {
      return {
        error: `Yeni odada onaylı kullanıcı kontenjanı dolu (en fazla ${MAX_USERS_PER_ROOM} kişi).`,
      };
    }
    if (result === "not-pending") {
      return { error: "Bekleyen oda değişikliği talebi bulunamadı." };
    }
    if (result === "not-approved") {
      return {
        error: "Bu kullanıcı artık onaylı olmadığından talep işlenemedi.",
      };
    }

    refreshAccountPages();
    return {
      success:
        decision === "APPROVED"
          ? "Oda değişikliği onaylandı."
          : "Oda değişikliği reddedildi.",
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { error: "İşlem yapılacak kullanıcı veya talep bulunamadı." };
    }
    throw error;
  }
}
