import assert from "node:assert/strict";
import {
  allocateLead,
  createAndDistributeLead,
  retryFailedNotifications,
} from "../../lib/distribution";
import { Lead, LeadAssignment, Provider } from "../../lib/models";

export async function runDistributionTests(): Promise<void> {
  const initialProviders = await Provider.find().sort({ code: 1 }).lean();
  assert.equal(initialProviders.length, 8, "Should have 8 providers");
  for (const p of initialProviders) {
    assert.equal(p.monthlyQuota, 10, `${p.code} quota should be 10`);
    assert.equal(p.leadsReceived, 0, `${p.code} used should be 0`);
  }
  console.log("PASS: 8 providers seeded with quota 10.");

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
  assert.ok(a.lead?.assignedProviderCodes.includes("P1"));

  const b = await createAndDistributeLead({
    customerName: "Test B",
    mobile: "9999999999",
    city: "Mumbai",
    serviceCode: "SERVICE_2",
    description: "Same mobile different service allowed",
  });
  assert.equal(b.ok, true);
  assert.ok(b.lead?.assignedProviderCodes.includes("P5"));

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
  assert.equal(raceOk.length, 1);
  assert.equal(race.filter((r) => r.duplicate).length, 4);
  assert.ok(
    raceOk[0].lead?.assignedProviderCodes.includes("P1") &&
      raceOk[0].lead?.assignedProviderCodes.includes("P4")
  );
  console.log("PASS: Duplicate prevention & mandatory providers verified.");

  const notifLead = await createAndDistributeLead({
    customerName: "Notif Test",
    mobile: "7777777777",
    city: "Pune",
    serviceCode: "SERVICE_1",
    description: "Simulate email failure test",
    simulateEmailFailure: true,
  });
  assert.equal(
    await LeadAssignment.countDocuments({
      leadId: notifLead.lead?.id,
      notificationStatus: "FAILED",
    }),
    1
  );
  const retryRes = await retryFailedNotifications();
  assert.equal(retryRes.succeeded, 1);
  assert.equal(
    await LeadAssignment.countDocuments({ leadId: notifLead.lead?.id }),
    3
  );
  console.log("PASS: Failed notification recorded & retried cleanly.");

  await Provider.updateOne({ code: "P5" }, { $set: { isActive: false } });
  const pending = await createAndDistributeLead({
    customerName: "Pending Test",
    mobile: "6666666666",
    city: "Chennai",
    serviceCode: "SERVICE_2",
    description: "Should stay pending while P5 inactive",
  });
  assert.equal(pending.lead?.status, "PENDING_ALLOCATION");
  assert.ok(pending.lead?.pendingReason?.toLowerCase().includes("inactive"));
  assert.equal(
    await LeadAssignment.countDocuments({ leadId: pending.lead?.id }),
    0
  );

  await Provider.updateOne({ code: "P5" }, { $set: { isActive: true } });
  const retriedAlloc = await allocateLead(pending.lead!.id);
  assert.equal(retriedAlloc.status, "ASSIGNED");
  assert.equal(retriedAlloc.assignedProviderCodes.length, 3);
  console.log("PASS: Mandatory inactive guard & retry allocation verified.");

  const batch = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      createAndDistributeLead({
        customerName: `Load ${i}`,
        mobile: `9000000${String(100 + i)}`,
        city: "Bengaluru",
        serviceCode: (["SERVICE_1", "SERVICE_2", "SERVICE_3"] as const)[i % 3],
        description: `Parallel load test enquiry #${i}`,
      })
    )
  );
  assert.equal(batch.filter((b) => b.ok).length, 20);

  for (const p of await Provider.find().lean()) {
    assert.ok(p.leadsReceived <= p.monthlyQuota);
    assert.equal(
      p.leadsReceived,
      await LeadAssignment.countDocuments({ providerCode: p.code })
    );
  }
  for (const l of await Lead.find().lean()) {
    const count = await LeadAssignment.countDocuments({ leadId: l._id });
    if (l.status === "ASSIGNED") assert.equal(count, 3);
    else assert.equal(count, 0);
  }
  console.log("PASS: 20 parallel leads consistent under quota cap.");
}
