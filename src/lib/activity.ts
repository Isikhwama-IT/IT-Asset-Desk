import type { Json } from "@/types/database";
import { headers } from "next/headers";
import { createSupabaseServerClient } from "./supabase-server";

type LogParams = {
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  entityLabel?: string;
  details?: Record<string, unknown>;
};

export async function logActivity(params: LogParams): Promise<void> {
  try {
    const headersList = await headers();
    const ip =
      headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      headersList.get("x-real-ip") ??
      null;
    const userAgent = headersList.get("user-agent") ?? null;

    if (!params.userId) {
      console.warn("Authentication event", params.action);
      return;
    }
    const supabase = await createSupabaseServerClient();

    const { error } = await supabase.from("activity_log").insert({
      user_id: params.userId ?? null,
      user_name: params.userName ?? null,
      user_email: params.userEmail ?? null,
      action: params.action,
      entity_type: params.entityType ?? null,
      entity_id: params.entityId ?? null,
      entity_label: params.entityLabel ?? null,
      details: (params.details ?? null) as Json,
      ip_address: ip,
      user_agent: userAgent,
    });
    if (error) console.error("Activity logging failed", error.code);
  } catch {
    // Never let logging break the main operation
  }
}
