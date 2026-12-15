import "server-only";
import { createClient } from "@supabase/supabase-js";

export function requestsEnabled() {
  return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY &&
    process.env.SUPABASE_SECRET_KEY && process.env.NEXT_PUBLIC_APP_URL);
}

export async function verifyRequest(token: string) {
  if (!requestsEnabled() || !token || token.length > 2048) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token }),
      signal: AbortSignal.timeout(6000),
    });
    const result = await response.json();
    return response.ok && result.success === true && result.action === "asset_request" &&
      result.hostname === new URL(process.env.NEXT_PUBLIC_APP_URL!).hostname;
  } catch {
    return false;
  }
}

export function requestWriter() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
