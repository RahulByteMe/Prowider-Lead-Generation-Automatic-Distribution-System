import { NextResponse } from "next/server";
import { isTestToolsAuthorized } from "@/lib/auth";
import { allocateLead } from "@/lib/distribution";
import { Lead } from "@/lib/models";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isTestToolsAuthorized())) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Unlock /test-tools first." },
      { status: 401 }
    );
  }

  await ensureSeeded();

  let body: { leadId?: string } = {};
  try {
    body = await request.json();
  } catch {
  }

  const pendingLeads = body.leadId
    ? await Lead.find({ _id: body.leadId, status: "PENDING_ALLOCATION" })
    : await Lead.find({ status: "PENDING_ALLOCATION" }).sort({ createdAt: 1 });

  if (pendingLeads.length === 0) {
    return NextResponse.json({
      ok: true,
      retried: 0,
      assigned: 0,
      stillPending: 0,
      results: [],
    });
  }

  const results = [];
  let assigned = 0;
  let stillPending = 0;

  for (const lead of pendingLeads) {
    const res = await allocateLead(String(lead._id));
    results.push(res);
    if (res.status === "ASSIGNED") assigned++;
    else stillPending++;
  }

  return NextResponse.json({
    ok: true,
    retried: pendingLeads.length,
    assigned,
    stillPending,
    results,
  });
}
