import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    if (!id) {
      return NextResponse.json(
        { success: false, product: null, message: "Product ID is required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.warn("Product lookup error:", error.message);
      return NextResponse.json({
        success: false,
        product: null,
        message: error.message,
      });
    }

    if (!data) {
      return NextResponse.json({
        success: false,
        product: null,
        message: "Product not found in database",
      });
    }

    return NextResponse.json(
      { success: true, product: data },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json({
      success: false,
      product: null,
      message: err.message,
    });
  }
}
