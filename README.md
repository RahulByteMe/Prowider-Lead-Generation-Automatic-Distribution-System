# Prowider — Lead Generation & Automatic Distribution System

Full-stack lead generation and automated distribution platform built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **MongoDB**, and **Mongoose**.

## Features Implemented

- **Customer Enquiry Form (`/request-service`)**: Public form with no service pre-selected, validation via Zod, and database-level duplicate enquiry prevention (`mobile + serviceCode` unique compound index).
- **Automatic Lead Distribution**: Allocates every lead to **exactly 3 providers** following strict mandatory rules and a persistent DB-backed round-robin rotation cursor (`Service.poolCursor`).
  - **Service 1**: Provider 1 (mandatory) + 2 from Providers 2, 3, 4.
  - **Service 2**: Provider 5 (mandatory) + 2 from Providers 6, 7, 8.
  - **Service 3**: Providers 1 & 4 (mandatory) + 1 from Providers 2, 3, 5, 6, 7, 8.
  - If a mandatory provider is inactive or out of quota, the lead is marked `PENDING_ALLOCATION` with the exact reason recorded.
- **Provider Dashboard (`/dashboard`)**: Displays all 8 providers with monthly quota (10), leads received, remaining quota, search, service filter, pagination, and notification delivery status.
- **Automatic Real-Time Updates**: Uses **Server-Sent Events (`/api/events`)** for instant updates plus a 3-second polling fallback (`/api/events/version`) so dashboards update automatically without refreshing across browser tabs (works both locally and on serverless hosts like Vercel).
- **Subscription & Payment Webhooks**:
  - `POST /api/subscribe` creates a `PENDING` payment record without activating the subscription.
  - `POST /api/webhook/payment-success` verifies HMAC-SHA256 `X-Webhook-Signature` (`crypto.timingSafeEqual`), prevents duplicate processing via unique `WebhookEvent.eventId` and atomic `PENDING -> SUCCEEDED` transitions, handles failed payments, records full event history, and resets the provider's quota to 10 only once per successful payment.
- **Protected Testing Panel (`/test-tools`)**: Unlocked via `TEST_TOOLS_KEY` (`httpOnly` HMAC-signed cookie). Supports generating 1 / 10 / 20 simultaneous leads, simulating email delivery failures and retrying them, toggling providers active/inactive, retrying pending allocations, simulating valid/failed/duplicate/invalid-signature webhooks, and resetting the database.

---

## Local Setup & Installation

### 1. Prerequisites
- Node.js 20+ (tested on Node 22)
- MongoDB (local MongoDB or a free MongoDB Atlas M0 cluster)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Update values as needed:
```env
MONGODB_URI=mongodb://127.0.0.1:27017/prowider
WEBHOOK_SECRET=prowider_webhook_secret_dev_2026
TEST_TOOLS_KEY=prowider-test-2026
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Seed the Database
```bash
npm run seed
```
*(The app also auto-seeds idempotently on first request when pointed at an empty MongoDB Atlas database.)*

### 5. Run the App
```bash
npm run dev
```
Open:
- `http://localhost:3000/` — Overview & allocation rules
- `http://localhost:3000/request-service` — Public customer enquiry form
- `http://localhost:3000/dashboard` — Live provider dashboard
- `http://localhost:3000/test-tools` — Protected testing panel (access key: `prowider-test-2026`)

### 6. Run Automated Verification Tests
```bash
npx tsx src/scripts/verify.ts
```
Runs an isolated end-to-end test suite against `prowider_verify` covering duplicate prevention, concurrent race conditions, 20 simultaneous leads under quota caps, inactive mandatory providers, failed notification retries, webhook signature validation, and duplicate webhook idempotency.

---

## Deployment Guide (MongoDB Atlas + Vercel)

1. **Create MongoDB Atlas cluster**:
   - Sign up at MongoDB Atlas and create a free M0 cluster.
   - Add a database user and allow network access (`0.0.0.0/0` for Vercel serverless).
   - Copy the connection string (`mongodb+srv://...`).
2. **Push repository to GitHub**.
3. **Deploy to Vercel**:
   - Import the GitHub repository in Vercel.
   - Set Environment Variables in Vercel project settings:
     - `MONGODB_URI` = your Atlas `mongodb+srv://...` URI
     - `WEBHOOK_SECRET` = strong random secret
     - `TEST_TOOLS_KEY` = strong passphrase (share with evaluators)
   - Click **Deploy**. On the first request, `ensureSeeded()` creates all 3 services, 8 providers, and syncs all unique indexes automatically.

---

## API Documentation

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | DB connectivity check & collection counts |
| `POST` | `/api/enquiries` | Public | Validate, save lead, and auto-distribute to 3 providers (`409` on duplicate mobile+service) |
| `GET` | `/api/dashboard` | Public | Query params: `search`, `service`, `provider`, `page`, `limit` |
| `GET` | `/api/events` | Public | Server-Sent Events stream for live dashboard updates |
| `GET` | `/api/events/version` | Public | Latest event version for fallback polling |
| `POST` | `/api/subscribe` | Public | Body: `{ providerCode, amount?, currency? }`. Creates a `PENDING` payment record |
| `POST` | `/api/webhook/payment-success` | HMAC Header | Verifies `X-Webhook-Signature` (HMAC-SHA256 of raw body). Handles `payment.succeeded` and `payment.failed` |
| `GET/POST/DELETE` | `/api/test-tools/auth` | Key / Cookie | Check, unlock (with `TEST_TOOLS_KEY`), or lock `/test-tools` |
| `GET` | `/api/test-tools/overview` | Test Cookie | Returns quotas, cursors, pending leads, failed notifications, payments, and webhook logs |
| `POST` | `/api/test-tools/generate-leads` | Test Cookie | Body: `{ count: 1..25, serviceCode: "MIXED"\|"SERVICE_1"\|..., simulateEmailFailure?: boolean }` |
| `POST` | `/api/test-tools/webhook-sim` | Test Cookie | Server-side webhook simulator (`success`, `failed`, `duplicate`, `invalid_signature`) |
| `PATCH` | `/api/test-tools/providers/[code]` | Test Cookie | Body: `{ isActive: boolean }` |
| `POST` | `/api/test-tools/retry-allocation` | Test Cookie | Body: `{ leadId? }` — retries pending lead allocation(s) |
| `POST` | `/api/test-tools/retry-notification` | Test Cookie | Body: `{ assignmentId? }` — retries failed email notification(s) |
| `POST` | `/api/test-tools/reset` | Test Cookie | Resets all test data and re-seeds the 3 services & 8 providers |

---

## Database Design

All data is stored in MongoDB using Mongoose with strict schema validation and unique compound indexes:

- **`services`**: Defines `SERVICE_1`, `SERVICE_2`, `SERVICE_3`, their `mandatoryProviderCodes`, `poolProviderCodes`, and the persisted **`poolCursor`** integer for fair round-robin rotation across server restarts.
- **`providers`**: Stores `P1`–`P8`, `services`, `monthlyQuota` (10), `leadsReceived` counter, `isActive`, and `subscriptionStatus`.
- **`leads`**: Customer enquiries with a **unique compound index `{ mobile: 1, serviceCode: 1 }`**. Enforces the duplicate enquiry rule at the database level even under simultaneous requests.
- **`leadassignments`**: Join collection linking `leadId` and `providerId` with a **unique compound index `{ leadId: 1, providerId: 1 }`** plus notification delivery status, error message, and attempt count.
- **`subscriptionpayments`**: Stores payment records (`paymentId` unique) transitioning atomically from `PENDING` → `SUCCEEDED` or `FAILED`.
- **`webhookevents`**: Immutable audit trail of all webhook callbacks with a **unique index on `eventId`**.
- **`systemevents`**: Append-only event log powering real-time SSE/polling dashboard sync.

---

## Lead Distribution & Concurrency Strategy

1. **Duplicate Prevention**: `Lead.create()` relies on the MongoDB unique compound index `{ mobile: 1, serviceCode: 1 }`. Under simultaneous duplicate requests, MongoDB guarantees exactly one insert succeeds and returns `E11000` (`409 Conflict`) for the rest.
2. **Atomic Quota Enforcement**: Each provider slot is reserved via a single-document conditional atomic update:
   ```ts
   Provider.findOneAndUpdate(
     { code, isActive: true, $expr: { $lt: ["$leadsReceived", "$monthlyQuota"] } },
     { $inc: { leadsReceived: 1 } },
     { new: true }
   );
   ```
   Because MongoDB evaluates the filter and executes `$inc` atomically under a document write lock, concurrent requests can never push `leadsReceived` above `monthlyQuota`.
3. **Fair Persistent Rotation**: Before selecting pool providers, the allocator atomically advances `Service.poolCursor` using `findOneAndUpdate(..., { $inc: { poolCursor: needed } })` to claim a unique starting offset in the database. This survives server restarts and prevents concurrent requests from picking the same pool members.
4. **No Partial Allocations**: If any mandatory provider is inactive/exhausted, fewer than 3 providers are available, or inserting `LeadAssignment` records fails, all previously reserved provider slots are rolled back atomically (`$inc: { leadsReceived: -1 }`), partial assignments are removed, and the lead is saved as `PENDING_ALLOCATION` with the exact reason.
5. **Notification Resilience**: Email notification delivery runs after the lead and its 3 assignments are safely persisted. Failures are recorded on the `LeadAssignment` document and can be retried idempotently without creating duplicate assignments.

---

## Webhook Security & Duplicate Event Prevention

- **HMAC-SHA256 Signature Verification**: `POST /api/webhook/payment-success` reads the raw request body, computes HMAC-SHA256 using `WEBHOOK_SECRET`, and compares against `X-Webhook-Signature` using `crypto.timingSafeEqual` to prevent timing attacks. Invalid signatures are rejected with `401` and logged in `webhookevents`.
- **Idempotency (Two Layers)**:
  1. **Event-level**: `eventId` is inserted into `webhookevents` (unique index) *before* modifying any payment or quota. Duplicate callbacks hit `E11000` and immediately return `409 Duplicate`.
  2. **Payment-level**: Payment status transitions atomically via `SubscriptionPayment.findOneAndUpdate({ _id, status: "PENDING" }, { $set: { status: "SUCCEEDED" } })`. Even a different `eventId` referencing an already-succeeded `paymentId` cannot reset a provider's quota twice.
- **Protected Test Tools**: `/test-tools` and all `/api/test-tools/*` endpoints require a valid `httpOnly` HMAC-signed session cookie unlocked with `TEST_TOOLS_KEY`. The `WEBHOOK_SECRET` never leaves the server.
