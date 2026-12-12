import { NextResponse } from "next/server";
import { randomBytes } from "crypto";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  const state = randomBytes(16).toString("hex");
  const params = new URLSearchParams({
    client_id: process.env.HEVY_CLIENT_ID ?? "",
    redirect_uri: `${origin}/api/auth/hevy/callback`,
    state,
  });
  const res = NextResponse.redirect(`https://hevy.com/oauth/authorize?${params}`);
  res.cookies.set("hevy_oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  return res;
}
