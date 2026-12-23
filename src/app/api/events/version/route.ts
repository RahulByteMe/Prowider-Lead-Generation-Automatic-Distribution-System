import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getLatestEventVersion } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeeded();
    const latest = await getLatestEventVersion();
    return NextResponse.json({
      ok: true,
      version: latest?.version ?? null,
      latestEvent: latest,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error" },
      { status: 500 }
    );
  }
}
