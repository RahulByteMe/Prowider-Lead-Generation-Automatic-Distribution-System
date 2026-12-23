import { NextResponse } from "next/server";
import { isTestToolsAuthorized } from "@/lib/auth";
import { retryFailedNotifications } from "@/lib/distribution";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isTestToolsAuthorized())) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Unlock /test-tools first." },
      { status: 401 }
    );
  }

  let body: { assignmentId?: string } = {};
  try {
    body = await request.json();
  } catch {
  }

  const result = await retryFailedNotifications(body.assignmentId);
  return NextResponse.json({ ok: true, ...result });
}
