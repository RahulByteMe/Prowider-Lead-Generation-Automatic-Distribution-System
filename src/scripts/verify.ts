import assert from "node:assert/strict";
import mongoose from "mongoose";
import crypto from "node:crypto";

process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/prowider_verify";
process.env.WEBHOOK_SECRET = "verify_secret_123";

import { resetDatabase } from "../lib/seed";
import {
  allocateLead,
  createAndDistributeLead,
  retryFailedNotifications,
} from "../lib/distribution";
import {
  Lead,
  LeadAssignment,
  Provider,
  SubscriptionPayment,
  WebhookEvent,
} from "../lib/models";
import { computeWebhookSignature } from "../lib/auth";
import { processPaymentWebhook } from "../lib/webhook";

async function run() {
  console.log("1. Resetting & seeding prowider_verify database...");
  await resetDatabase();

  const initialProviders = await Provider.find().sort({ code: 1 }).lean();
  assert.equal(initialProviders.length, 8, "Should have 8 providers");
  for (const p of initialProviders) {
    assert.equal(p.monthlyQuota, 10, `${p.code} quota should be 10`);
    assert.equal(p.leadsReceived, 0, `${p.code} used should be 0`);
  }
  console.log("   PASS: 8 providers seeded with quota 10.");

  console.log("2. Testing duplicate enquiry rules (same mobile/service vs different service)...");
  const a = await createAndDistributeLead({
    customerName: "Test A",
    mobile: "9999999999",
    city: "Mumbai",
    serviceCode: "SERVICE_1",
    description: "First enquiry for service 1",
  });
  assert.equal(a.ok, true);
  assert.equal(a.lead?.status, "ASSIGNED");
  assert.equal(a.lead?.assignedProviderCodes.length, 3);
  assert.ok(a.lead?.assignedProviderCodes.includes("P1"), "Service 1 must include P1");

  const b = await createAndDistributeLead({
    customerName: "Test B",
    mobile: "9999999999",
    city: "Mumbai",
    serviceCode: "SERVICE_2",
    description: "Same mobile different service allowed",
  });
  assert.equal(b.ok, true);
  assert.equal(b.lead?.status, "ASSIGNED");
  assert.ok(b.lead?.assignedProviderCodes.includes("P5"), "Service 2 must include P5");

  const c = await createAndDistributeLead({
    customerName: "Test C",
    mobile: "9999999999",
    city: "Mumbai",
    serviceCode: "SERVICE_1",
    description: "Duplicate should be blocked",
  });
  assert.equal(c.ok, false);
  assert.equal(c.duplicate, true);

  const race = await Promise.all(
    Array.from({ length: 5 }, (_, i) =>
      createAndDistributeLead({
        customerName: `Race ${i}`,
        mobile: "8888888888",
        city: "Delhi",
        serviceCode: "SERVICE_3",
        description: "Simultaneous duplicate race test",
      })
    )
  );
  const raceOk = race.filter((r) => r.ok);
  const raceDup = race.filter((r) => r.duplicate);
  assert.equal(raceOk.length, 1, "Only 1 of 5 simultaneous duplicates may succeed");
  assert.equal(raceDup.length, 4, "4 of 5 simultaneous duplicates must be blocked");
  assert.ok(
    raceOk[0].lead?.assignedProviderCodes.includes("P1") &&
      raceOk[0].lead?.assignedProviderCodes.includes("P4"),
    "Service 3 must include P1 and P4"
  );
  console.log("   PASS: Duplicate prevention & mandatory providers verified.");

  console.log("3. Testing notification failure + retry (no duplicate assignments)...");
  const notifLead = await createAndDistributeLead({
    customerName: "Notif Test",
    mobile: "7777777777",
    city: "Pune",
    serviceCode: "SERVICE_1",
    description: "Simulate email failure test",
    simulateEmailFailure: true,
  });
  assert.equal(notifLead.ok, true);
  assert.equal(notifLead.lead?.status, "ASSIGNED");
  const failedBefore = await LeadAssignment.countDocuments({
    leadId: notifLead.lead?.id,
    notificationStatus: "FAILED",
  });
  assert.equal(failedBefore, 1, "Should have 1 failed notification recorded");

  const retryRes = await retryFailedNotifications();
  assert.equal(retryRes.succeeded, 1, "Retry should succeed");
  const totalAssignmentsForLead = await LeadAssignment.countDocuments({
    leadId: notifLead.lead?.id,
  });
  assert.equal(totalAssignmentsForLead, 3, "Retry must NOT create duplicate assignments");
  console.log("   PASS: Failed notification recorded & retried cleanly.");

  console.log("4. Testing inactive mandatory provider -> PENDING_ALLOCATION & retry...");
  await Provider.updateOne({ code: "P5" }, { $set: { isActive: false } });
  const pending = await createAndDistributeLead({
    customerName: "Pending Test",
    mobile: "6666666666",
    city: "Chennai",
    serviceCode: "SERVICE_2",
    description: "Should stay pending while P5 inactive",
  });
  assert.equal(pending.ok, true);
  assert.equal(pending.lead?.status, "PENDING_ALLOCATION");
  assert.ok(
    pending.lead?.pendingReason?.toLowerCase().includes("inactive"),
    "Reason should mention inactive mandatory provider"
  );
  const pendingAssignments = await LeadAssignment.countDocuments({
    leadId: pending.lead?.id,
  });
  assert.equal(pendingAssignments, 0, "Pending lead must have 0 assignments");

  await Provider.updateOne({ code: "P5" }, { $set: { isActive: true } });
  const retriedAlloc = await allocateLead(pending.lead!.id);
  assert.equal(retriedAlloc.status, "ASSIGNED");
  assert.equal(retriedAlloc.assignedProviderCodes.length, 3);
  console.log("   PASS: Mandatory inactive guard & retry allocation verified.");

  console.log("5. Stress testing 20 simultaneous leads under quota cap (10/provider)...");
  const batch = await Promise.all(
    Array.from({ length: 20 }, (_, i) => {
      const svc = (["SERVICE_1", "SERVICE_2", "SERVICE_3"] as const)[i % 3];
      return createAndDistributeLead({
        customerName: `Load ${i}`,
        mobile: `9000000${String(100 + i)}`,
        city: "Bengaluru",
        serviceCode: svc,
        description: `Parallel load test enquiry #${i}`,
      });
    })
  );
  assert.equal(batch.filter((b) => b.ok).length, 20, "All 20 unique leads should be saved");

  const providersAfter = await Provider.find().lean();
  for (const p of providersAfter) {
    assert.ok(
      p.leadsReceived <= p.monthlyQuota,
      `${p.code} exceeded quota: ${p.leadsReceived}/${p.monthlyQuota}`
    );
    const actualCount = await LeadAssignment.countDocuments({ providerCode: p.code });
    assert.equal(
      p.leadsReceived,
      actualCount,
      `${p.code} counter (${p.leadsReceived}) must match LeadAssignment count (${actualCount})`
    );
  }

  const allLeads = await Lead.find().lean();
  for (const l of allLeads) {
    const count = await LeadAssignment.countDocuments({ leadId: l._id });
    if (l.status === "ASSIGNED") {
      assert.equal(count, 3, `Assigned lead ${l._id} must have exactly 3 assignments`);
    } else {
      assert.equal(count, 0, `Pending lead ${l._id} must have 0 assignments`);
      assert.ok(Boolean(l.pendingReason), `Pending lead ${l._id} must have pendingReason`);
    }
  }
  console.log(
    "   PASS: 20 parallel leads consistent! No quota overflow, no partial allocations."
  );

  console.log("6. Testing payment webhook security, failure, and idempotency...");
  const p1 = await Provider.findOne({ code: "P1" }).lean();
  assert.ok(p1 && p1.leadsReceived > 0, "P1 should have received leads before reset");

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
  const p1AfterFail = await Provider.findOne({ code: "P1" }).lean();
  assert.equal(p1AfterFail?.leadsReceived, p1!.leadsReceived, "Failed payment must not reset quota");

  const okBody = JSON.stringify({
    eventId: "evt_ok_1",
    eventType: "payment.succeeded",
    paymentId: payId,
    providerCode: "P1",
  });
  const okRes = await processPaymentWebhook(okBody, computeWebhookSignature(okBody));
  assert.equal(okRes.httpStatus, 200);
  assert.equal(okRes.body.status, "PROCESSED");
  const p1AfterOk = await Provider.findOne({ code: "P1" }).lean();
  assert.equal(p1AfterOk?.leadsReceived, 0, "Quota must reset to 10 (0 used)");

  await Provider.updateOne({ code: "P1" }, { $set: { leadsReceived: 1 } });

  const dupRes = await processPaymentWebhook(okBody, computeWebhookSignature(okBody));
  assert.equal(dupRes.httpStatus, 409);
  assert.equal(dupRes.body.status, "DUPLICATE");
  const p1AfterDup = await Provider.findOne({ code: "P1" }).lean();
  assert.equal(p1AfterDup?.leadsReceived, 1, "Duplicate webhook MUST NOT reset quota again");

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
  const p1AfterDup2 = await Provider.findOne({ code: "P1" }).lean();
  assert.equal(
    p1AfterDup2?.leadsReceived,
    1,
    "Second event for same paymentId MUST NOT reset quota again"
  );

  const webhookCount = await WebhookEvent.countDocuments();
  assert.ok(webhookCount >= 4, "Webhook event history must be recorded");
  console.log("   PASS: Webhook signature, failure, reset, and idempotency verified.");

  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  console.log("\nALL VERIFICATION TESTS PASSED!");
}

run().catch(async (err) => {
  console.error("\nVERIFICATION FAILED:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
