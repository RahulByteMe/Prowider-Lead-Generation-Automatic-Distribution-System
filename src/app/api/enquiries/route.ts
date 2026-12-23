import { NextResponse } from "next/server";
import { createAndDistributeLead } from "@/lib/distribution";
import { createEnquirySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = createEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || "Validation failed.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const outcome = await createAndDistributeLead(parsed.data);
    if (outcome.duplicate) {
      return NextResponse.json(
        {
          ok: false,
          duplicate: true,
          error: outcome.error,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        lead: outcome.lead,
        notifications: outcome.notifications,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/enquiries error:", err);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to save and distribute enquiry.",
      },
      { status: 500 }
    );
  }
}
