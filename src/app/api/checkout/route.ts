import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { items?: unknown[]; subtotal?: number };
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }
  const orderId = `VTX-${Math.floor(10000 + Math.random() * 89999)}`;
  return NextResponse.json({
    ok: true,
    orderId,
    subtotal: body.subtotal ?? 0,
    mode: "simulated",
  });
}
