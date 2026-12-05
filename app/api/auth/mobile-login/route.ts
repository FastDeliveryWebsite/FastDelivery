import { NextRequest, NextResponse } from "next/server";
import { signUserToken, USER_COOKIE_NAME } from "@/lib/auth";
import { findOrCreateUserByPhone } from "@/lib/mobileUser";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone } = body || {};

    const { user, error } = await findOrCreateUserByPhone(String(phone || ""));
    if (!user) {
      return NextResponse.json(
        { success: false, message: error || "Could not verify mobile number." },
        { status: 400 }
      );
    }

    const token = await signUserToken({
      id: user.id,
      phone: user.phone,
      role: "customer",
    });

    const response = NextResponse.json({
      success: true,
      message: "Signed in with mobile number.",
      user: {
        id: user.id,
        phone: user.phone,
      },
    });

    response.cookies.set({
      name: USER_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch (err: any) {
    console.error("Mobile login error:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Failed to sign in." },
      { status: 500 }
    );
  }
}
