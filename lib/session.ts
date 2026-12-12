import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

export function sessionUserIdFrom(value: string | undefined): number | null {
  if (!value) return null;
  if (!process.env.SESSION_SECRET) return null;
  const [id, sig] = value.split(".");
  const expected = createHmac("sha256", process.env.SESSION_SECRET)
    .update(id)
    .digest("hex");
  if (!sig || sig.length !== expected.length) return null;
  return timingSafeEqual(Buffer.from(sig), Buffer.from(expected)) ? Number(id) : null;
}

export async function currentUserId(): Promise<number | null> {
  const jar = await cookies();
  return sessionUserIdFrom(jar.get("liftcoach_session")?.value);
}
