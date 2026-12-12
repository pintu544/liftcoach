import { NextResponse } from "next/server";
import { createHmac } from "crypto";
import { upsertUserWithTokens } from "@/lib/db";

function signSession(userId: number): string {
  const sig = createHmac("sha256", process.env.SESSION_SECRET ?? "")
    .update(String(userId))
    .digest("hex");
  return `${userId}.${sig}`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = req.headers
    .get("cookie")
    ?.match(/hevy_oauth_state=([^;]+)/)?.[1];
  if (!code || !state || state !== cookieState) {
    return NextResponse.redirect(`${url.origin}/?auth=failed`);
  }

  // Token exchange: form-encoded, no redirect_uri per Hevy docs.
  const tokenRes = await fetch("https://hevy.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: process.env.HEVY_CLIENT_ID ?? "",
      client_secret: process.env.HEVY_CLIENT_SECRET ?? "",
    }),
  });
  if (!tokenRes.ok) {
    return NextResponse.redirect(`${url.origin}/?auth=token-failed`);
  }
  const tokens = await tokenRes.json();

  const meRes = await fetch("https://api.hevyapp.com/v1/user/info", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
    cache: "no-store",
  });
  const me = meRes.ok ? await meRes.json() : null;
  const hevyUserId = String(me?.data?.id ?? me?.id ?? "unknown");
  const username = me?.data?.name ?? "hevy-user";

  const userId = await upsertUserWithTokens(
    hevyUserId,
    username,
    tokens.access_token,
    tokens.refresh_token ?? null,
    tokens.expires_in ?? null,
  );

  const res = NextResponse.redirect(`${url.origin}/me`);
  res.cookies.set("liftcoach_session", signSession(userId), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  res.cookies.delete("hevy_oauth_state");
  return res;
}
