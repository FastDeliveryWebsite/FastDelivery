import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export async function GET() {
  try {
    // 1. Fetch Orders from DB
    const { data: orders, error: ordersError } = await supabaseAdmin
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.warn("Orders fetch warning in overview:", ordersError.message);
    }

    const orderList = orders || [];

    // 2. Calculate Total Sales (sum of non-cancelled orders)
    const validOrders = orderList.filter((o) => o.status !== "Cancelled");
    const totalSales = validOrders.reduce(
      (sum, o) => sum + Number(o.total_amount || 0),
      0
    );

    // 3. Calculate Total Orders
    const totalOrders = orderList.length;

    // 4. Calculate Pending Orders (Action required)
    const pendingOrders = orderList.filter(
      (o) =>
        o.status === "Order Placed" ||
        o.status === "Packed at Mandi" ||
        o.status === "Out for Delivery"
    ).length;

    // 5. Fetch Active Customers from users table
    let customerCount = 0;
    try {
      const { count, error: userError } = await supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true });

      if (!userError && typeof count === "number") {
        customerCount = count;
      } else {
        // Fallback: count distinct customer emails from orders
        const distinctEmails = new Set(
          orderList.map((o) => o.customer_email || o.customer_phone).filter(Boolean)
        );
        customerCount = distinctEmails.size;
      }
    } catch {
      const distinctEmails = new Set(
        orderList.map((o) => o.customer_email || o.customer_phone).filter(Boolean)
      );
      customerCount = distinctEmails.size;
    }

    // 6. Fetch Active Products count
    let productCount = 0;
    try {
      const { count, error: prodError } = await supabaseAdmin
        .from("products")
        .select("id", { count: "exact", head: true });
      if (!prodError && typeof count === "number") {
        productCount = count;
      }
    } catch {
      productCount = 0;
    }

    // 7. Format Top 5 Recent Orders for the table
    const recentOrders = orderList.slice(0, 5).map((order) => {
      let itemsSummary = "Items";
      if (Array.isArray(order.items) && order.items.length > 0) {
        const itemNames = order.items
          .map((i: any) =>
            (i.name || "Item")
              .replace(/\s*\(\s*pack\s+of\s+[^)]+\)/gi, "")
              .replace(/\s*-\s*pack\s+of\s+[^,\-]+/gi, "")
              .replace(/\s*pack\s+of\s+\d+/gi, "")
              .trim()
          )
          .slice(0, 2);
        itemsSummary = `${itemNames.join(", ")}${
          order.items.length > 2 ? ` (+${order.items.length - 2} more)` : ` (${order.items.length} items)`
        }`;
      }

      return {
        id: order.order_number || order.id,
        rawId: order.id,
        customer: order.customer_name || "Customer",
        area: order.landmark
          ? `${order.delivery_address} (Near ${order.landmark})`
          : order.delivery_address || "Bilariyaganj",
        phone: order.customer_phone || "",
        items: itemsSummary,
        total: `₹${Number(order.total_amount || 0)}`,
        status: order.status || "Order Placed",
        created_at: order.created_at,
      };
    });

    return NextResponse.json(
      {
        success: true,
        stats: {
          totalSales,
          totalOrders,
          activeCustomers: customerCount,
          pendingOrders,
          activeProducts: productCount,
        },
        recentOrders,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (err: any) {
    console.error("Admin overview API error:", err);
    return NextResponse.json(
      {
        success: false,
        message: err.message,
        stats: {
          totalSales: 0,
          totalOrders: 0,
          activeCustomers: 0,
          pendingOrders: 0,
          activeProducts: 0,
        },
        recentOrders: [],
      },
      { status: 500 }
    );
  }
}
