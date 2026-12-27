"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";

import {
  passwordResetRequestSchema,
  passwordResetSchema,
} from "@/lib/auth-schemas";
import {
  createPasswordResetUrl,
  isPasswordResetEmailConfigured,
  sendPasswordResetEmail,
} from "@/lib/password-reset-email";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";

type ActionState = {
  error?: string;
  message?: string;
};

const TOKEN_LIFETIME_MILLISECONDS = 60 * 60_000;

export async function requestPasswordResetAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = passwordResetRequestSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Geçerli bir e-posta girin.",
    };
  }

  if (!isPasswordResetEmailConfigured()) {
    return {
      error:
        "Şifre sıfırlama e-postası yapılandırılmamış. SMTP ayarlarını kontrol edin.",
    };
  }

  const email = parsed.data.email;
  const clientIp = getClientIp(await headers());
  const allowed = await Promise.all([
    consumeRateLimit("password-reset:email", email, 3, 60 * 60_000),
    clientIp
      ? consumeRateLimit("password-reset:ip", clientIp, 5, 60 * 60_000)
      : Promise.resolve(true),
  ]);
  if (allowed.some((isAllowed) => !isAllowed)) {
    return {
      error:
        "Çok fazla sıfırlama isteği yapıldı. Lütfen bir saat sonra tekrar deneyin.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  let tokenHash: string | null = null;
  let resetUrl: string | null = null;

  if (user) {
    const token = randomBytes(32).toString("base64url");
    tokenHash = createHash("sha256").update(token).digest("hex");
    resetUrl = createPasswordResetUrl(token);
    const now = new Date();

    try {
      await prisma.$transaction([
        prisma.passwordResetToken.deleteMany({
          where: {
            OR: [{ userId: user.id }, { expiresAt: { lte: now } }],
          },
        }),
        prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt: new Date(now.getTime() + TOKEN_LIFETIME_MILLISECONDS),
          },
        }),
      ]);

      await sendPasswordResetEmail(email, resetUrl);
    } catch (error) {
      if (tokenHash) {
        await prisma.passwordResetToken.deleteMany({
          where: { tokenHash },
        });
      }
      console.error("Could not send password reset email.", error);
      return {
        error:
          "Sıfırlama e-postası gönderilemedi. SMTP ayarlarını kontrol edip tekrar deneyin.",
      };
    }
  }

  return {
    message:
      "E-posta adresi sistemde kayıtlıysa, şifre sıfırlama bağlantısı gönderildi.",
  };
}

export async function resetPasswordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = passwordResetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Bilgileri kontrol edin.",
    };
  }

  const tokenHash = createHash("sha256")
    .update(parsed.data.token)
    .digest("hex");
  const clientIp = getClientIp(await headers());
  const allowed = await Promise.all([
    consumeRateLimit(
      "password-reset:consume:token",
      tokenHash,
      10,
      15 * 60_000,
    ),
    clientIp
      ? consumeRateLimit("password-reset:consume:ip", clientIp, 30, 15 * 60_000)
      : Promise.resolve(true),
  ]);
  if (allowed.some((isAllowed) => !isAllowed)) {
    return {
      error:
        "Çok fazla parola değiştirme denemesi yapıldı. Lütfen daha sonra tekrar deneyin.",
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const now = new Date();

  const wasReset = await prisma.$transaction(async (transaction) => {
    const token = await transaction.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true },
    });

    if (!token || token.expiresAt <= now) {
      return false;
    }

    const consumed = await transaction.passwordResetToken.deleteMany({
      where: { id: token.id, expiresAt: { gt: now } },
    });
    if (consumed.count !== 1) {
      return false;
    }

    await transaction.user.update({
      where: { id: token.userId },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
    });
    await transaction.passwordResetToken.deleteMany({
      where: { userId: token.userId },
    });
    return true;
  });

  if (!wasReset) {
    await prisma.passwordResetToken.deleteMany({
      where: {
        OR: [{ tokenHash }, { expiresAt: { lte: now } }],
      },
    });
    return {
      error: "Sıfırlama bağlantısı geçersiz veya süresi dolmuş.",
    };
  }

  return { message: "Parolanız güncellendi. Yeni parolanızla giriş yapın." };
}
