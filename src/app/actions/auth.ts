"use server";

import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { signIn, signOut } from "@/auth";
import { loginSchema, registrationSchema } from "@/lib/auth-schemas";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  countApprovedRoomUsers,
  lockRoomCapacity,
  MAX_USERS_PER_ROOM,
} from "@/lib/room-capacity";

type ActionState = {
  error?: string;
};

function getFormValue(formData: FormData, key: string) {
  return formData.get(key);
}

function getSafeCallbackUrl(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return "/dashboard";
  }

  return /^\/(?:admin|dashboard)(?:\/|$)/.test(value) ? value : "/dashboard";
}

export async function loginAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: getFormValue(formData, "email"),
    password: getFormValue(formData, "password"),
    blockNumber: getFormValue(formData, "blockNumber"),
    apartmentNumber: getFormValue(formData, "apartmentNumber"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: getSafeCallbackUrl(getFormValue(formData, "callbackUrl")),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type !== "CredentialsSignin") {
        throw error;
      }
      return {
        error: "Giriş başarısız. Bilgilerinizi kontrol edip tekrar deneyin.",
      };
    }

    throw error;
  }

  return {};
}

export async function registerAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registrationSchema.safeParse({
    fullName: getFormValue(formData, "fullName"),
    email: getFormValue(formData, "email"),
    password: getFormValue(formData, "password"),
    blockNumber: getFormValue(formData, "blockNumber"),
    apartmentNumber: getFormValue(formData, "apartmentNumber"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  const clientIp = getClientIp(await headers());
  const registrationLimits = await Promise.all([
    consumeRateLimit("registration:email", parsed.data.email, 3, 60 * 60_000),
    clientIp
      ? consumeRateLimit("registration:ip", clientIp, 5, 60 * 60_000)
      : Promise.resolve(true),
  ]);
  if (registrationLimits.some((allowed) => !allowed)) {
    return {
      error:
        "Çok fazla kayıt denemesi yapıldı. Lütfen daha sonra tekrar deneyin.",
    };
  }

  const { password, ...userData } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const hasCapacity = await prisma.$transaction(async (transaction) => {
      await lockRoomCapacity(
        transaction,
        userData.blockNumber,
        userData.apartmentNumber,
      );
      const approvedUsers = await countApprovedRoomUsers(
        transaction,
        userData.blockNumber,
        userData.apartmentNumber,
      );
      if (approvedUsers >= MAX_USERS_PER_ROOM) {
        return false;
      }

      await transaction.user.create({
        data: {
          ...userData,
          passwordHash,
          role: "RESIDENT",
          status: "PENDING",
        },
      });
      return true;
    });

    if (!hasCapacity) {
      return {
        error: `Bu odada onaylı kullanıcı kontenjanı dolu (en fazla ${MAX_USERS_PER_ROOM} kişi).`,
      };
    }
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Bu e-posta adresi zaten kayıtlı." };
    }

    throw error;
  }

  redirect("/login?registered=1");
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
