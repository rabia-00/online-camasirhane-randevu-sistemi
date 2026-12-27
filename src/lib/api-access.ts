import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type AccessResult =
  | { user: { id: string; email: string; role: string } }
  | { response: Response };

export async function requireApprovedResident(
  request: Request,
  action: string,
): Promise<AccessResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      response: Response.json(
        { error: "Giriş yapmanız gerekiyor." },
        { status: 401 },
      ),
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      isActive: true,
      blockNumber: true,
      apartmentNumber: true,
    },
  });
  if (
    !user ||
    !user.isActive ||
    user.role !== "RESIDENT" ||
    user.status !== "APPROVED" ||
    !user.blockNumber.trim() ||
    !user.apartmentNumber.trim()
  ) {
    const forwardedFor = request.headers.get("x-forwarded-for");
    await prisma.auditLog.create({
      data: {
        userId: user?.id,
        email: user?.email ?? session.user.email,
        action,
        result: "FORBIDDEN",
        ipAddress: forwardedFor?.split(",")[0]?.trim() ?? null,
      },
    });
    return {
      response: Response.json(
        { error: "Bu işlem için yurt sakini onayı gereklidir." },
        { status: 403 },
      ),
    };
  }

  return { user };
}

export function isAccessDenied(
  result: AccessResult,
): result is { response: Response } {
  return "response" in result;
}
