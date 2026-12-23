import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { ensureSeeded } from "@/lib/seed";
import { Provider, Service } from "@/lib/models";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeeded();
    const [services, providers] = await Promise.all([
      Service.countDocuments(),
      Provider.countDocuments(),
    ]);
    return NextResponse.json({
      ok: true,
      dbState: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      services,
      providers,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Database health check failed",
      },
      { status: 500 }
    );
  }
}
