import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { readDb, updateDb } from '@/lib/db';
import type { Order, OrderItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your name').max(60),
  address: z.string().trim().min(5, 'Please enter a delivery address').max(200),
});

export async function GET() {
  const db = await readDb();
  const orders = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ orders });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid checkout details' },
      { status: 400 }
    );
  }

  const result = await updateDb((db) => {
    if (db.cart.length === 0) {
      return { error: 'Your bag is empty', status: 400 as const };
    }

    const productMap = new Map(db.products.map((p) => [p.id, p]));
    const items: OrderItem[] = [];

    for (const cartItem of db.cart) {
      const product = productMap.get(cartItem.productId);
      if (!product) continue;

      items.push({
        productId: product.id,
        name: product.name,
        brand: product.brand,
        size: cartItem.size,
        quantity: cartItem.quantity,
        price: product.price,
        category: product.category,
      });

      const currentStock = product.stockBySize[cartItem.size] ?? 0;
      product.stockBySize[cartItem.size] = Math.max(0, currentStock - cartItem.quantity);
    }

    if (items.length === 0) {
      return { error: 'No valid products found in bag', status: 400 as const };
    }

    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const order: Order = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}`,
      customerName: parsed.data.customerName,
      address: parsed.data.address,
      items,
      totalAmount,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
      feedbackSubmitted: false,
    };

    db.orders.unshift(order);
    db.cart = [];
    return { order, status: 201 as const };
  });

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ order: result.order }, { status: result.status });
}