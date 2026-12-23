import { NextResponse } from "next/server";
import { isTestToolsAuthorized } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { Provider } from "@/lib/models";
import { publishEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  if (!(await isTestToolsAuthorized())) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Unlock /test-tools first." },
      { status: 401 }
    );
  }

  await ensureSeeded();
  const { code } = await context.params;

  let body: { isActive?: boolean } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  if (typeof body.isActive !== "boolean") {
    return NextResponse.json(
      { ok: false, error: "isActive boolean is required." },
      { status: 400 }
    );
  }

  const provider = await Provider.findOneAndUpdate(
    { code },
    { $set: { isActive: body.isActive } },
    { new: true }
  );

  if (!provider) {
    return NextResponse.json(
      { ok: false, error: `Provider ${code} not found.` },
      { status: 404 }
    );
  }

  await publishEvent(
    "PROVIDER_UPDATED",
    `${provider.name} marked ${provider.isActive ? "ACTIVE" : "INACTIVE"}`
  );

  return NextResponse.json({
    ok: true,
    provider: {
      code: provider.code,
      name: provider.name,
      isActive: provider.isActive,
    },
  });
}
