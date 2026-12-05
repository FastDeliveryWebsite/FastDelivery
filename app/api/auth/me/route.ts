import { NextRequest, NextResponse } from "next/server";
import { verifyUserToken, USER_COOKIE_NAME } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(USER_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const payload = await verifyUserToken(token);
    if (!payload) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const { data: dbUser } = await supabaseAdmin
      .from("users")
      .select("id, phone")
      .eq("id", payload.id)
      .maybeSingle();

    return NextResponse.json({
      authenticated: true,
      user: {
        id: dbUser?.id || payload.id,
        phone: dbUser?.phone || payload.phone,
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false, user: null });
  }
}
