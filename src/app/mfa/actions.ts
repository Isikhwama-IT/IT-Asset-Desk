"use server";

import { getSession } from "@/lib/supabase-server";
import { logActivity } from "@/lib/activity";

export async function recordVerification() {
  const user = await getSession();
  if (user?.app_metadata?.role === "admin") {
    await logActivity({ userId: user.id, userEmail: user.email, action: "login" });
  }
}
