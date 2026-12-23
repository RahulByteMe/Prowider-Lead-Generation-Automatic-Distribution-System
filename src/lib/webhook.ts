import { verifyWebhookSignature } from "./auth";
import { MONTHLY_DEFAULT_QUOTA } from "./constants";
import { isDuplicateKeyError } from "./distribution";
import { publishEvent } from "./events";
import { Provider, SubscriptionPayment, WebhookEvent } from "./models";
import { ensureSeeded } from "./seed";
import { webhookPayloadSchema } from "./validation";

export interface WebhookProcessResult {
  httpStatus: number;
  body: {
    ok: boolean;
    status: "PROCESSED" | "DUPLICATE" | "FAILED_PAYMENT" | "REJECTED";
    message: string;
    eventId?: string;
    paymentId?: string;
    providerCode?: string;
  };
}

export async function processPaymentWebhook(
  rawBody: string,
  signatureHeader: string | null | undefined
): Promise<WebhookProcessResult> {
  await ensureSeeded();

  let parsedRaw: Record<string, unknown> = {};
  try {
    parsedRaw = JSON.parse(rawBody);
  } catch {
    return {
      httpStatus: 400,
      body: {
        ok: false,
        status: "REJECTED",
        message: "Invalid JSON payload.",
      },
    };
  }

  const signatureValid = verifyWebhookSignature(rawBody, signatureHeader);
  if (!signatureValid) {

    const rejectedEventId = `rej_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await WebhookEvent.create({
      eventId: rejectedEventId,
      paymentId: typeof parsedRaw.paymentId === "string" ? parsedRaw.paymentId : null,
      providerCode:
        typeof parsedRaw.providerCode === "string" ? parsedRaw.providerCode : null,
      eventType:
        typeof parsedRaw.eventType === "string" ? parsedRaw.eventType : "unknown",
      signatureValid: false,
      status: "REJECTED",
      message: "Invalid or missing X-Webhook-Signature header.",
      payload: parsedRaw,
    });

    return {
      httpStatus: 401,
      body: {
        ok: false,
        status: "REJECTED",
        message: "Invalid webhook signature. Request rejected.",
      },
    };
  }

  const validated = webhookPayloadSchema.safeParse(parsedRaw);
  if (!validated.success) {
    return {
      httpStatus: 400,
      body: {
        ok: false,
        status: "REJECTED",
        message: validated.error.issues[0]?.message || "Invalid webhook payload.",
      },
    };
  }

  const data = validated.data;

  try {
    await WebhookEvent.create({
      eventId: data.eventId,
      paymentId: data.paymentId,
      providerCode: data.providerCode,
      eventType: data.eventType,
      signatureValid: true,
      status: data.eventType === "payment.succeeded" ? "PROCESSED" : "FAILED_PAYMENT",
      message:
        data.eventType === "payment.succeeded"
          ? "Webhook verified and processing subscription activation."
          : `Payment failed: ${data.failureReason || "Gateway declined payment"}`,
      payload: parsedRaw,
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return {
        httpStatus: 409,
        body: {
          ok: false,
          status: "DUPLICATE",
          eventId: data.eventId,
          paymentId: data.paymentId,
          providerCode: data.providerCode,
          message: `Duplicate webhook event '${data.eventId}' ignored. Quota was NOT reset again.`,
        },
      };
    }
    throw err;
  }

  const payment = await SubscriptionPayment.findOne({ paymentId: data.paymentId });
  if (!payment) {
    await WebhookEvent.updateOne(
      { eventId: data.eventId },
      {
        $set: {
          status: "REJECTED",
          message: `Payment record '${data.paymentId}' not found.`,
        },
      }
    );
    return {
      httpStatus: 404,
      body: {
        ok: false,
        status: "REJECTED",
        eventId: data.eventId,
        paymentId: data.paymentId,
        message: `Payment record '${data.paymentId}' not found.`,
      },
    };
  }

  if (data.eventType === "payment.failed") {
    const reason = data.failureReason || "Payment declined by gateway";
    await SubscriptionPayment.updateOne(
      { _id: payment._id, status: "PENDING" },
      { $set: { status: "FAILED", failureReason: reason } }
    );
    await publishEvent(
      "PAYMENT_UPDATED",
      `Payment ${data.paymentId} failed for ${payment.providerCode}: ${reason}`
    );
    return {
      httpStatus: 200,
      body: {
        ok: true,
        status: "FAILED_PAYMENT",
        eventId: data.eventId,
        paymentId: data.paymentId,
        providerCode: payment.providerCode,
        message: `Failed payment recorded for ${payment.providerCode}. Subscription not activated and quota unchanged.`,
      },
    };
  }

  const updatedPayment = await SubscriptionPayment.findOneAndUpdate(
    { _id: payment._id, status: "PENDING" },
    { $set: { status: "SUCCEEDED", failureReason: null } },
    { new: true }
  );

  if (!updatedPayment) {
    await WebhookEvent.updateOne(
      { eventId: data.eventId },
      {
        $set: {
          status: "DUPLICATE",
          message: `Payment '${data.paymentId}' was already processed (status: ${payment.status}). Quota NOT reset again.`,
        },
      }
    );
    return {
      httpStatus: 409,
      body: {
        ok: false,
        status: "DUPLICATE",
        eventId: data.eventId,
        paymentId: data.paymentId,
        providerCode: payment.providerCode,
        message: `Payment '${data.paymentId}' was already finalized (${payment.status}). Quota was NOT reset again.`,
      },
    };
  }

  const provider = await Provider.findOneAndUpdate(
    { code: payment.providerCode },
    {
      $set: {
        subscriptionStatus: "ACTIVE",
        isActive: true,
        monthlyQuota: MONTHLY_DEFAULT_QUOTA,
        leadsReceived: 0,
        lastQuotaResetAt: new Date(),
      },
    },
    { new: true }
  );

  const msg = `Subscription activated for ${provider?.name ?? payment.providerCode}. Monthly quota reset to ${MONTHLY_DEFAULT_QUOTA} (0 used).`;
  await WebhookEvent.updateOne(
    { eventId: data.eventId },
    { $set: { status: "PROCESSED", message: msg } }
  );

  await publishEvent("QUOTA_RESET", msg);

  return {
    httpStatus: 200,
    body: {
      ok: true,
      status: "PROCESSED",
      eventId: data.eventId,
      paymentId: data.paymentId,
      providerCode: payment.providerCode,
      message: msg,
    },
  };
}
