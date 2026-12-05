import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { USER_COOKIE_NAME, verifyUserToken, signUserToken } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { findOrCreateUserByPhone } from "@/lib/mobileUser";

export const dynamic = "force-dynamic";

// GET: Fetch orders strictly belonging to the logged-in mobile user
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(USER_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Please enter your mobile number first.", orders: [] },
        { status: 401 }
      );
    }

    const payload = await verifyUserToken(token);
    if (!payload?.id || !payload?.phone) {
      return NextResponse.json(
        { success: false, message: "Session expired. Please enter your mobile number again.", orders: [] },
        { status: 401 }
      );
    }

    const { normalized } = normalizePhone(payload.phone);

    // Query strictly by this user's unique ID or their exact normalized mobile number
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .or(`user_id.eq.${payload.id},customer_phone.eq.${normalized}`)
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("User orders fetch warning:", error.message);
      return NextResponse.json({
        success: true,
        orders: [],
        tablePending: error.code === "PGRST205",
      });
    }

    return NextResponse.json(
      {
        success: true,
        orders: data || [],
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message, orders: [] },
      { status: 500 }
    );
  }
}

// POST: Place a new order into Supabase DB (no login required, automatically links to unique mobile user)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customer_name,
      customer_email,
      customer_phone,
      delivery_address,
      landmark,
      pincode,
      notes,
      items,
      payment_method,
    } = body;

    // Validation
    if (!customer_name || !customer_name.trim()) {
      return NextResponse.json(
        { success: false, message: "Customer full name is required." },
        { status: 400 }
      );
    }

    const { valid: isPhoneValid, normalized: normalizedPhone } = normalizePhone(customer_phone);
    if (!isPhoneValid) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid 10-digit mobile number for delivery." },
        { status: 400 }
      );
    }

    if (!delivery_address || !delivery_address.trim()) {
      return NextResponse.json(
        { success: false, message: "Complete delivery address is required." },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, message: "Cart cannot be empty. Please add items to order." },
        { status: 400 }
      );
    }

    // Ensure unique user record exists for this mobile number so user_id never mismatches
    const { user: mobileUser } = await findOrCreateUserByPhone(normalizedPhone);

    // Calculate subtotal
    const subtotal = items.reduce((sum: number, item: any) => {
      const price = Number(item.price || item.product?.price || 0);
      const qty = Number(item.quantity || 1);
      return sum + price * qty;
    }, 0);

    const delivery_fee = 0; // Pure product price only
    const total_amount = subtotal;

    // Generate unique Bilariyaganj Order Number
    const order_number = `FD-${Math.floor(10000 + Math.random() * 90000)}`;

    // Format clean items JSON payload
    const formattedItems = items.map((i: any) => {
      const prod = i.product || i;
      return {
        id: prod.id,
        name: prod.name,
        weight: prod.weight || "1 Unit",
        price: Number(prod.price),
        quantity: Number(i.quantity || 1),
        image: prod.image || "/placeholder.png",
      };
    });

    const newOrderPayload = {
      order_number,
      user_id: mobileUser?.id || null,
      customer_name: customer_name.trim(),
      customer_email: customer_email?.trim() || `${normalizedPhone}@fastdelivery.in`,
      customer_phone: normalizedPhone,
      delivery_address: delivery_address.trim(),
      landmark: landmark ? landmark.trim() : null,
      pincode: pincode ? pincode.trim() : "276121",
      notes: notes ? notes.trim() : null,
      items: formattedItems,
      subtotal,
      delivery_fee,
      total_amount,
      payment_method: payment_method || "Cash on Delivery",
      status: "Order Placed",
      rider_name: "Bilariyaganj Express Courier",
      rider_phone: "+919876543210",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from("orders")
      .insert([newOrderPayload])
      .select()
      .single();

    if (error) {
      console.error("Error inserting order to Supabase:", error);
      if (error.code === "PGRST205") {
        return NextResponse.json({
          success: true,
          message: "Order placed successfully! (Table pending in Supabase)",
          order: { id: order_number, ...newOrderPayload },
          tablePending: true,
        });
      }

      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: "Order placed successfully!",
      order: data,
    });

    // If user isn't currently signed in, automatically sign them in for this mobile number
    // so clicking "Track Order" on the confirmation screen works immediately
    const existingToken = req.cookies.get(USER_COOKIE_NAME)?.value;
    if (!existingToken && mobileUser) {
      const token = await signUserToken({
        id: mobileUser.id,
        phone: mobileUser.phone,
        role: "customer",
      });
      response.cookies.set({
        name: USER_COOKIE_NAME,
        value: token,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "Failed to place order." },
      { status: 500 }
    );
  }
}
