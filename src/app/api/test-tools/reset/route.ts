import { NextResponse } from "next/server";
import { isTestToolsAuthorized } from "@/lib/auth";
import { resetDatabase } from "@/lib/seed";
import { publishEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function POST() {
  if (!(await isTestToolsAuthorized())) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Unlock /test-tools first." },
      { status: 401 }
    );
  }

  await resetDatabase();
  await publishEvent("DB_RESET", "Database reset to initial 3 services & 8 providers");

  return NextResponse.json({
    ok: true,
    message:
      "Database reset to clean initial state (3 services, 8 providers, 0 leads, quotas reset to 10).",
  });
}
