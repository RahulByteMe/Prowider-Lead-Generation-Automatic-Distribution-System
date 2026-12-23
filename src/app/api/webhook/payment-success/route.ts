import { NextResponse } from "next/server";
import { processPaymentWebhook } from "@/lib/webhook";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-webhook-signature");

  try {
    const result = await processPaymentWebhook(rawBody, signature);
    return NextResponse.json(result.body, { status: result.httpStatus });
  } catch (err) {
    console.error("POST /api/webhook/payment-success error:", err);
    return NextResponse.json(
      {
        ok: false,
        status: "REJECTED",
        message: err instanceof Error ? err.message : "Webhook processing error.",
      },
      { status: 500 }
    );
  }
}
