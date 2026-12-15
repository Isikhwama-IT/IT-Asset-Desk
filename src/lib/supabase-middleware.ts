import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh the session — do not remove this call
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  function redirectTo(destination: string) {
    const response = NextResponse.redirect(new URL(destination, request.url), 303);
    for (const cookie of supabaseResponse.cookies.getAll()) response.cookies.set(cookie);
    return response;
  }

  if (path === "/request") return supabaseResponse;
  if (!user) return path === "/login" ? supabaseResponse : redirectTo("/login");

  const admin = user.app_metadata?.role === "admin";
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const active = data?.currentAuthenticationMethods.some(method =>
    typeof method === "object" && ["password", "oauth", "sso/saml", "otp"].includes(method.method) &&
    method.timestamp > Date.now() / 1000 - 12 * 60 * 60
  );
  if (!active) {
    await supabase.auth.signOut({ scope: "local" });
    return redirectTo("/login");
  }

  if (admin) {
    if (data?.currentLevel !== "aal2") {
      return path === "/mfa" ? supabaseResponse : redirectTo("/mfa");
    }
  }
  if (path === "/login" || path === "/mfa" ||
      (!admin && /^\/(audit|settings|onboarding|requests)(\/|$)/.test(path))) {
    return redirectTo("/assets?view=dashboard");
  }

  supabaseResponse.headers.set("Cache-Control", "private, no-store");
  return supabaseResponse;
}
