import {
  INITIAL_PROVIDERS,
  INITIAL_SERVICES,
  getCurrentMonthKey,
} from "./constants";
import { connectDB } from "./db";
import {
  Lead,
  LeadAssignment,
  Provider,
  Service,
  SubscriptionPayment,
  SystemEvent,
  WebhookEvent,
} from "./models";

let seedPromise: Promise<void> | null = null;
let indexesEnsured = false;

async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) return;
  await Promise.all([
    Service.syncIndexes(),
    Provider.syncIndexes(),
    Lead.syncIndexes(),
    LeadAssignment.syncIndexes(),
    SubscriptionPayment.syncIndexes(),
    WebhookEvent.syncIndexes(),
    SystemEvent.syncIndexes(),
  ]);
  indexesEnsured = true;
}

export async function ensureSeeded(): Promise<void> {
  await connectDB();

  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    await ensureIndexes();

    const serviceCount = await Service.countDocuments();
    if (serviceCount < INITIAL_SERVICES.length) {
      for (const svc of INITIAL_SERVICES) {
        await Service.updateOne(
          { code: svc.code },
          {
            $setOnInsert: {
              ...svc,
              poolCursor: 0,
            },
          },
          { upsert: true }
        );
      }
    }

    const providerCount = await Provider.countDocuments();
    const currentMonth = getCurrentMonthKey();
    if (providerCount < INITIAL_PROVIDERS.length) {
      for (const prov of INITIAL_PROVIDERS) {
        await Provider.updateOne(
          { code: prov.code },
          {
            $setOnInsert: {
              ...prov,
              leadsReceived: 0,
              isActive: true,
              subscriptionStatus: "ACTIVE",
              currentMonth,
              lastQuotaResetAt: new Date(),
            },
          },
          { upsert: true }
        );
      }
    }
  })().finally(() => {
    seedPromise = null;
  });

  return seedPromise;
}

export async function resetDatabase(): Promise<void> {
  await connectDB();
  await Promise.all([
    LeadAssignment.deleteMany({}),
    Lead.deleteMany({}),
    SubscriptionPayment.deleteMany({}),
    WebhookEvent.deleteMany({}),
    SystemEvent.deleteMany({}),
  ]);

  const currentMonth = getCurrentMonthKey();

  for (const svc of INITIAL_SERVICES) {
    await Service.updateOne(
      { code: svc.code },
      {
        $set: {
          name: svc.name,
          description: svc.description,
          mandatoryProviderCodes: svc.mandatoryProviderCodes,
          poolProviderCodes: svc.poolProviderCodes,
          poolCursor: 0,
        },
      },
      { upsert: true }
    );
  }

  for (const prov of INITIAL_PROVIDERS) {
    await Provider.updateOne(
      { code: prov.code },
      {
        $set: {
          name: prov.name,
          email: prov.email,
          services: prov.services,
          monthlyQuota: prov.monthlyQuota,
          leadsReceived: 0,
          isActive: true,
          subscriptionStatus: "ACTIVE",
          currentMonth,
          lastQuotaResetAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  await ensureIndexes();
}
