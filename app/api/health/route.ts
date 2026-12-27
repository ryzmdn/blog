import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = createSupabasePublicClient();
    const { error } = await supabase.from("posts").select("id").limit(1);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { ok: true, timestamp: new Date().toISOString() },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Health check failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
