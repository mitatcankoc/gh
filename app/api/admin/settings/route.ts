import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const KEYS = ["RESEND_API_KEY", "ALERT_EMAIL_TO"] as const;

type SystemKey = (typeof KEYS)[number];

export async function GET(_request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    if (userError || (userData as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("system_settings")
      .select("key, value")
      .in("key", KEYS as unknown as string[]);

    if (error) {
      // Table veya kayıt yoksa, varsayılan boş değerlerle devam et
      console.error("Error fetching system settings:", error);
    }

    const map = new Map<SystemKey, string>();
    (data || []).forEach((row: any) => {
      if (KEYS.includes(row.key as SystemKey)) {
        map.set(row.key as SystemKey, row.value as string);
      }
    });

    return NextResponse.json({
      resendApiKey: map.get("RESEND_API_KEY") ?? null,
      alertEmailTo: map.get("ALERT_EMAIL_TO") ?? null,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? null,
      supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? null,
    });
  } catch (error) {
    console.error("Unexpected error in GET /api/admin/settings:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    if (userError || (userData as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const { resendApiKey, alertEmailTo } = body as {
      resendApiKey?: string | null;
      alertEmailTo?: string | null;
    };

    const payload: { key: string; value: string }[] = [];

    if (typeof resendApiKey === "string" && resendApiKey.trim() !== "") {
      payload.push({
        key: "RESEND_API_KEY",
        value: resendApiKey.trim(),
      });
    }

    if (typeof alertEmailTo === "string" && alertEmailTo.trim() !== "") {
      payload.push({
        key: "ALERT_EMAIL_TO",
        value: alertEmailTo.trim(),
      });
    }

    if (payload.length === 0) {
      return NextResponse.json(
        { error: "No settings to update" },
        { status: 400 },
      );
    }

    const { error } = await (supabase as any)
      .from("system_settings")
      .upsert(payload, { onConflict: "key" });

    if (error) {
      console.error("Error updating system settings:", error);
      return NextResponse.json(
        { error: "Failed to save settings" },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unexpected error in POST /api/admin/settings:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
