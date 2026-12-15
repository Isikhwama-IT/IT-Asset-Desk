"use server";

import { createClient } from "@supabase/supabase-js";
import { requestWriter, requestsEnabled, verifyRequest } from "@/lib/request-server";
import { sendAssetRequestEmail } from "@/lib/email";

function getAnonClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export async function publicRequestsEnabled() { return requestsEnabled(); }

export async function getPublicCategories() {
  const supabase = getAnonClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .order("name");
  if (error) return [];
  return data ?? [];
}

export async function submitAssetRequest(form: {
  requesterName: string;
  requesterEmail: string;
  categoryId: string;
  token: string;
  reason: string;
}): Promise<{ success?: true; error?: string }> {
  if (!form || typeof form.requesterName !== "string" || typeof form.requesterEmail !== "string" ||
      typeof form.categoryId !== "string" || typeof form.reason !== "string" || typeof form.token !== "string" ||
      !form.requesterName.trim() || form.requesterName.length > 120 || /[\r\n]/.test(form.requesterName) ||
      form.requesterEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.requesterEmail.trim()) ||
      form.reason.length > 2000 || !/^[a-f0-9-]{36}$/i.test(form.categoryId)) {
    return { error: "Check your name, email, category and reason (up to 2,000 characters)." };
  }
  if (!(await verifyRequest(form.token))) return { error: "Verification failed. Please try again." };
  const { data: category } = await getAnonClient().from("categories").select("name").eq("id", form.categoryId).single();
  if (!category) return { error: "Choose a valid category." };

  const id = crypto.randomUUID();
  const supabase = requestWriter();
  const { error } = await supabase
    .from("asset_requests")
    .insert({
      id,
      requester_name: form.requesterName.trim(),
      requester_email: form.requesterEmail.trim(),
      category_id: form.categoryId,
      category_name: category.name,
      reason: form.reason.trim() || null,
    });

  if (error) return { error: "Unable to save the request. Please contact IT." };

  try {
    await sendAssetRequestEmail({
      requestId: id,
      requesterName: form.requesterName.trim(),
      requesterEmail: form.requesterEmail.trim(),
      categoryName: category.name,
      reason: form.reason.trim(),
    });
  } catch (e) {
    console.error("Email send failed:", e);
  }

  return { success: true };
}
