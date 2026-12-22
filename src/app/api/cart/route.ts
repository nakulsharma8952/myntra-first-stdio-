import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { readDb, updateDb } from '@/lib/db';
import type { Product } from '@/lib/types';

export const dynamic = 'force-dynamic';

const addToCartSchema = z.object({
  productId: z.string().min(1),
  size: z.enum(['S', 'M', 'L', 'XL']),
  quantity: z.number().int().min(1).max(10).optional(),
  confidencePct: z.number().min(0).max(100).optional(),
});

const patchCartSchema = z.object({
  id: z.string().min(1),
  quantity: z.number().int().min(0).max(10),
});

function buildCartResponse(
  cart: { id: string; productId: string; size: string; quantity: number; confidencePct?: number }[],
  products: Product[]
) {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const items = cart
    .map((item) => {
      const product = productMap.get(item.productId);
      if (!product) return null;
      return {
        ...item,
        product,
        lineTotal: product.price * item.quantity,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const totalMrp = items.reduce((sum, item) => sum + item.product.mrp * item.quantity, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return { items, subtotal, totalMrp, savings: Math.max(0, totalMrp - subtotal), count };
}

export async function GET() {
  const db = await readDb();
  return NextResponse.json(buildCartResponse(db.cart, db.products));
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = addToCartSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid cart request' },
      { status: 400 }
    );
  }

  const { productId, size, quantity = 1, confidencePct } = parsed.data;

  const result = await updateDb((db) => {
    const product = db.products.find((p) => p.id === productId);
    if (!product) return { error: 'Product not found', status: 404 as const };

    if ((product.stockBySize[size] ?? 0) <= 0) {
      return { error: `Size ${size} is out of stock`, status: 400 as const };
    }

    const existing = db.cart.find((item) => item.productId === productId && item.size === size);
    if (existing) {
      existing.quantity = Math.min(10, existing.quantity + quantity);
      if (confidencePct !== undefined) existing.confidencePct = confidencePct;
    } else {
      db.cart.push({
        id: `cart-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        productId,
        size,
        quantity,
        confidencePct,
      });
    }

    return { payload: buildCartResponse(db.cart, db.products), status: 201 as const };
  });

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result.payload, { status: result.status });
}

export async function PATCH(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = patchCartSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid quantity update' },
      { status: 400 }
    );
  }

  const { id, quantity } = parsed.data;
  const payload = await updateDb((db) => {
    const idx = db.cart.findIndex((item) => item.id === id);
    if (idx === -1) return null;

    if (quantity === 0) db.cart.splice(idx, 1);
    else db.cart[idx].quantity = quantity;

    return buildCartResponse(db.cart, db.products);
  });

  if (!payload) {
    return NextResponse.json({ error: 'Cart item not found' }, { status: 404 });
  }
  return NextResponse.json(payload);
}

export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  const payload = await updateDb((db) => {
    if (id) {
      db.cart = db.cart.filter((item) => item.id !== id);
    } else {
      db.cart = [];
    }
    return buildCartResponse(db.cart, db.products);
  });
  return NextResponse.json(payload);
}