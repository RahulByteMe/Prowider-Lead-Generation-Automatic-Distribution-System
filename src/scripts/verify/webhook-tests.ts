import assert from "node:assert/strict";
import crypto from "node:crypto";
import { computeWebhookSignature } from "../../lib/auth";
import { Provider, SubscriptionPayment, WebhookEvent } from "../../lib/models";
import { processPaymentWebhook } from "../../lib/webhook";

export async function runWebhookTests(): Promise<void> {
  const p1 = await Provider.findOne({ code: "P1" }).lean();
  assert.ok(p1 && p1.leadsReceived > 0);

  const payId = `pay_${crypto.randomBytes(4).toString("hex")}`;
  await SubscriptionPayment.create({
    paymentId: payId,
    providerId: p1!._id,
    providerCode: "P1",
    amount: 999,
    currency: "INR",
    status: "PENDING",
  });

  const badPayload = JSON.stringify({
    eventId: "evt_bad_1",
    eventType: "payment.succeeded",
    paymentId: payId,
    providerCode: "P1",
  });
  const badRes = await processPaymentWebhook(badPayload, "invalid_sig");
  assert.equal(badRes.httpStatus, 401);
  assert.equal(badRes.body.status, "REJECTED");

  const failPayId = `pay_${crypto.randomBytes(4).toString("hex")}`;
  await SubscriptionPayment.create({
    paymentId: failPayId,
    providerId: p1!._id,
    providerCode: "P1",
    amount: 999,
    currency: "INR",
    status: "PENDING",
  });
  const failBody = JSON.stringify({
    eventId: "evt_fail_1",
    eventType: "payment.failed",
    paymentId: failPayId,
    providerCode: "P1",
    failureReason: "Insufficient funds",
  });
  const failRes = await processPaymentWebhook(
    failBody,
    computeWebhookSignature(failBody)
  );
  assert.equal(failRes.httpStatus, 200);
  assert.equal(failRes.body.status, "FAILED_PAYMENT");
  assert.equal(
    (await Provider.findOne({ code: "P1" }).lean())?.leadsReceived,
    p1!.leadsReceived
  );

  const okBody = JSON.stringify({
    eventId: "evt_ok_1",
    eventType: "payment.succeeded",
    paymentId: payId,
    providerCode: "P1",
  });
  const okRes = await processPaymentWebhook(
    okBody,
    computeWebhookSignature(okBody)
  );
  assert.equal(okRes.httpStatus, 200);
  assert.equal(okRes.body.status, "PROCESSED");
  assert.equal(
    (await Provider.findOne({ code: "P1" }).lean())?.leadsReceived,
    0
  );

  await Provider.updateOne({ code: "P1" }, { $set: { leadsReceived: 1 } });

  const dupRes = await processPaymentWebhook(
    okBody,
    computeWebhookSignature(okBody)
  );
  assert.equal(dupRes.httpStatus, 409);
  assert.equal(dupRes.body.status, "DUPLICATE");
  assert.equal(
    (await Provider.findOne({ code: "P1" }).lean())?.leadsReceived,
    1
  );

  const dupPayBody = JSON.stringify({
    eventId: "evt_ok_2",
    eventType: "payment.succeeded",
    paymentId: payId,
    providerCode: "P1",
  });
  const dupPayRes = await processPaymentWebhook(
    dupPayBody,
    computeWebhookSignature(dupPayBody)
  );
  assert.equal(dupPayRes.httpStatus, 409);
  assert.equal(dupPayRes.body.status, "DUPLICATE");
  assert.equal(
    (await Provider.findOne({ code: "P1" }).lean())?.leadsReceived,
    1
  );

  assert.ok((await WebhookEvent.countDocuments()) >= 4);
  console.log(
    "PASS: Webhook signature, failure, reset, and idempotency verified."
  );
}
