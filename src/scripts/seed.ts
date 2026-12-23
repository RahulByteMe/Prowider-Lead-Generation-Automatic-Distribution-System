import { ensureSeeded } from "../lib/seed";
import mongoose from "mongoose";

async function main() {
  if (!process.env.MONGODB_URI) {
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/prowider";
  }
  console.log("Seeding Prowider database...");
  await ensureSeeded();
  console.log("Seed complete (3 services, 8 providers, all indexes synced).");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
