import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import authConfig from "@/auth.config";
import { loginSchema } from "@/lib/auth-schemas";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getClientIp } from "@/lib/rate-limit";

const WINDOW_MINUTES = 15;
const dummyPasswordHash = bcrypt.hashSync(randomBytes(32).toString("hex"), 10);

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
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const { email, password, blockNumber, apartmentNumber } = parsed.data;
        const clientIp = getClientIp(request.headers);
        const [canAttemptForEmail, canAttemptForIp] = await Promise.all([
          consumeRateLimit("login:email", email, 5, WINDOW_MINUTES * 60_000),
          clientIp
            ? consumeRateLimit(
                "login:ip",
                clientIp,
                20,
                WINDOW_MINUTES * 60_000,
              )
            : Promise.resolve(true),
        ]);
        if (!canAttemptForEmail || !canAttemptForIp) {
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

        const emailKey = createHash("sha256")
          .update(`login:email:${email}`)
          .digest("hex");
        await prisma.loginAttempt.deleteMany({ where: { emailKey } });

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
