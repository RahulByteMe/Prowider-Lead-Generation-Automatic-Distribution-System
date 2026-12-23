import { NextResponse } from "next/server";
import {
  TEST_TOOLS_COOKIE_NAME,
  createTestToolsSessionToken,
  isTestToolsAuthorized,
  verifyTestToolsKey,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const authorized = await isTestToolsAuthorized();
  return NextResponse.json({ ok: true, authorized });
}

export async function POST(request: Request) {
  let body: { key?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const key = typeof body.key === "string" ? body.key : "";
  if (!key || !verifyTestToolsKey(key)) {
    return NextResponse.json(
      { ok: false, error: "Invalid test tools access key." },
      { status: 401 }
    );
  }

  const token = createTestToolsSessionToken();
  const res = NextResponse.json({ ok: true, authorized: true });
  res.cookies.set(TEST_TOOLS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authorized: false });
  res.cookies.set(TEST_TOOLS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
