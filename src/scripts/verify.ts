import mongoose from "mongoose";

process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/prowider_verify";
process.env.WEBHOOK_SECRET = "verify_secret_123";

import { resetDatabase } from "../lib/seed";
import { runDistributionTests } from "./verify/distribution-tests";
import { runWebhookTests } from "./verify/webhook-tests";

async function run() {
  console.log("Resetting prowider_verify database...");
  await resetDatabase();
  await runDistributionTests();
  await runWebhookTests();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  console.log("\nALL VERIFICATION TESTS PASSED!");
}

run().catch(async (err) => {
  console.error("\nVERIFICATION FAILED:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
