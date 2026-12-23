import { NextResponse } from "next/server";
import crypto from "crypto";
import { ensureSeeded } from "@/lib/seed";
import { Provider, SubscriptionPayment } from "@/lib/models";
import { subscribeSchema } from "@/lib/validation";
import { publishEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await ensureSeeded();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid input." },
      { status: 400 }
    );
  }

  const provider = await Provider.findOne({ code: parsed.data.providerCode });
  if (!provider) {
    return NextResponse.json(
      { ok: false, error: `Provider '${parsed.data.providerCode}' not found.` },
      { status: 404 }
    );
  }

  const paymentId = `pay_${crypto.randomBytes(6).toString("hex")}`;
  const payment = await SubscriptionPayment.create({
    paymentId,
    providerId: provider._id,
    providerCode: provider.code,
    amount: parsed.data.amount,
    currency: parsed.data.currency,
    status: "PENDING",
    failureReason: null,
  });

  await Provider.updateOne(
    { _id: provider._id },
    { $set: { subscriptionStatus: "PENDING" } }
  );

  await publishEvent(
    "PAYMENT_UPDATED",
    `Pending subscription payment ${paymentId} created for ${provider.name}`
  );

  return NextResponse.json(
    {
      ok: true,
      message:
        "Pending payment record created. Subscription will only activate after verified webhook confirmation.",
      payment: {
        paymentId: payment.paymentId,
        providerCode: payment.providerCode,
        providerName: provider.name,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        createdAt: payment.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
