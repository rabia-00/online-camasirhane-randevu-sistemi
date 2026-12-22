import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import authConfig from "@/auth.config";
import { loginSchema } from "@/lib/auth-schemas";
import { prisma } from "@/lib/prisma";

const ATTEMPT_LIMIT = 5;
const WINDOW_MINUTES = 15;
const dummyPasswordHash = bcrypt.hashSync(randomBytes(32).toString("hex"), 10);

async function consumeLoginAttempt(email: string) {
  const emailKey = createHash("sha256").update(email).digest("hex");
  await prisma.loginAttempt.deleteMany({
    where: {
      windowStartedAt: {
        lt: new Date(Date.now() - WINDOW_MINUTES * 60_000),
      },
    },
  });

  const attempts = await prisma.$queryRaw<{ attempts: number }[]>`
    INSERT INTO "LoginAttempt" ("emailKey", "attempts", "windowStartedAt", "createdAt", "updatedAt")
    VALUES (${emailKey}, 1, NOW(), NOW(), NOW())
    ON CONFLICT ("emailKey") DO UPDATE SET
      "attempts" = CASE
        WHEN "LoginAttempt"."windowStartedAt" <= NOW() - (${WINDOW_MINUTES} * INTERVAL '1 minute') THEN 1
        ELSE "LoginAttempt"."attempts" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "LoginAttempt"."windowStartedAt" <= NOW() - (${WINDOW_MINUTES} * INTERVAL '1 minute') THEN NOW()
        ELSE "LoginAttempt"."windowStartedAt"
      END,
      "updatedAt" = NOW()
    RETURNING "attempts"
  `;

  return attempts[0].attempts <= ATTEMPT_LIMIT;
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-posta", type: "email" },
        password: { label: "Parola", type: "password" },
        blockNumber: { label: "Blok", type: "text" },
        apartmentNumber: { label: "Daire numarası", type: "text" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const { email, password, blockNumber, apartmentNumber } = parsed.data;
        const canAttemptLogin = await consumeLoginAttempt(email);
        if (!canAttemptLogin) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
        });
        const passwordMatches = await bcrypt.compare(
          password,
          user?.passwordHash ?? dummyPasswordHash,
        );

        if (
          !user ||
          !passwordMatches ||
          user.blockNumber.toLowerCase() !== blockNumber.toLowerCase() ||
          user.apartmentNumber.toLowerCase() !== apartmentNumber.toLowerCase()
        ) {
          return null;
        }

        await prisma.loginAttempt.deleteMany({
          where: { emailKey: createHash("sha256").update(email).digest("hex") },
        });

        return {
          id: user.id,
          name: user.fullName,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
});
