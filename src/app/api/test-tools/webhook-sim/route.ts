import { NextResponse } from "next/server";
import crypto from "crypto";
import { computeWebhookSignature, isTestToolsAuthorized } from "@/lib/auth";
import { processPaymentWebhook } from "@/lib/webhook";
import { ensureSeeded } from "@/lib/seed";
import { Provider, SubscriptionPayment, WebhookEvent } from "@/lib/models";
import { publishEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

type SimulationAction =
  | "success"
  | "failed"
  | "duplicate"
  | "invalid_signature";

export async function POST(request: Request) {
  if (!(await isTestToolsAuthorized())) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized. Unlock /test-tools first." },
      { status: 401 }
    );
  }

  await ensureSeeded();

  let body: {
    action?: SimulationAction;
    providerCode?: string;
    paymentId?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const action = body.action || "success";
  const providerCode = body.providerCode || "P1";

  if (action === "duplicate") {

    const lastSuccess = await WebhookEvent.findOne({
      eventType: "payment.succeeded",
      signatureValid: true,
      status: "PROCESSED",
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!lastSuccess) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No processed payment.succeeded webhook event found yet. Run 'Simulate Successful Payment' first.",
        },
        { status: 400 }
      );
    }

    const rawBody = JSON.stringify(lastSuccess.payload);
    const sig = computeWebhookSignature(rawBody);
    const result = await processPaymentWebhook(rawBody, sig);
    return NextResponse.json(
      {
        action,
        httpStatus: result.httpStatus,
        replayedEventId: lastSuccess.eventId,
        ...result.body,
      },
      { status: 200 }
    );
  }

  let payment = body.paymentId
    ? await SubscriptionPayment.findOne({ paymentId: body.paymentId })
    : null;

  if (!payment) {
    const provider = await Provider.findOne({ code: providerCode });
    if (!provider) {
      return NextResponse.json(
        { ok: false, error: `Provider ${providerCode} not found.` },
        { status: 404 }
      );
    }

    const paymentId = `pay_${crypto.randomBytes(6).toString("hex")}`;
    payment = await SubscriptionPayment.create({
      paymentId,
      providerId: provider._id,
      providerCode: provider.code,
      amount: 999,
      currency: "INR",
      status: "PENDING",
      failureReason: null,
    });
    await Provider.updateOne(
      { _id: provider._id },
      { $set: { subscriptionStatus: "PENDING" } }
    );
    await publishEvent(
      "PAYMENT_UPDATED",
      `Pending subscription ${paymentId} created for ${provider.name}`
    );
  }

  const eventId = `evt_${crypto.randomBytes(6).toString("hex")}`;
  const payload = {
    eventId,
    eventType: action === "failed" ? "payment.failed" : "payment.succeeded",
    paymentId: payment.paymentId,
    providerCode: payment.providerCode,
    amount: payment.amount,
    currency: payment.currency,
    failureReason:
      action === "failed" ? "Simulated card declined by issuer" : undefined,
    timestamp: new Date().toISOString(),
  };

  const rawBody = JSON.stringify(payload);
  const signature =
    action === "invalid_signature"
      ? "bad_signature_00000000000000000000000000000000"
      : computeWebhookSignature(rawBody);

  const result = await processPaymentWebhook(rawBody, signature);
  return NextResponse.json(
    {
      action,
      httpStatus: result.httpStatus,
      ...result.body,
    },
    { status: 200 }
  );
}
