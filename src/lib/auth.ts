import crypto from "crypto";
import { cookies } from "next/headers";

export const TEST_TOOLS_COOKIE_NAME = "prowider_test_auth";

export function getWebhookSecret(): string {
  return process.env.WEBHOOK_SECRET || "prowider_webhook_secret_dev_2026";
}

export function getTestToolsKey(): string {
  return process.env.TEST_TOOLS_KEY || "prowider-test-2026";
}

export function computeWebhookSignature(
  rawBody: string,
  secret = getWebhookSecret()
): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyWebhookSignature(
  rawBody: string,
  providedSignature: string | null | undefined,
  secret = getWebhookSecret()
): boolean {
  if (!providedSignature || typeof providedSignature !== "string") {
    return false;
  }
  const cleanSig = providedSignature.replace(/^sha256=/i, "").trim();
  const expected = computeWebhookSignature(rawBody, secret);

  const a = Buffer.from(cleanSig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function deriveSessionToken(key: string): string {
  return crypto
    .createHmac("sha256", `session:${key}`)
    .update("prowider-test-tools-authorized")
    .digest("hex");
}

export function verifyTestToolsKey(providedKey: string): boolean {
  const expected = getTestToolsKey();
  const a = Buffer.from(providedKey.trim(), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createTestToolsSessionToken(): string {
  return deriveSessionToken(getTestToolsKey());
}

export async function isTestToolsAuthorized(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TEST_TOOLS_COOKIE_NAME)?.value;
  if (!token) return false;
  const expected = createTestToolsSessionToken();
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
