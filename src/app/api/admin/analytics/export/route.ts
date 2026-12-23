import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  createMachineAnalyticsCsv,
  getAdminAnalytics,
} from "@/lib/admin-analytics";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const analytics = await getAdminAnalytics();
  const csv = createMachineAnalyticsCsv(analytics.machines);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="machine-analytics.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
