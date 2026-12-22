import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { readDb, updateDb } from '@/lib/db';
import type { FitFeedback } from '@/lib/types';

export const dynamic = 'force-dynamic';

const feedbackSchema = z.object({
  orderId: z.string().min(1),
  productId: z.string().min(1),
  sizeOrdered: z.enum(['S', 'M', 'L', 'XL']),
  heightCm: z.number().min(130).max(220),
  weightKg: z.number().min(35).max(160),
  preferredFit: z.enum(['Slim', 'Regular', 'Relaxed']),
  outcome: z.enum(['Perfect Fit', 'Too Tight', 'Too Loose', 'Length Issue', 'Color Mismatch']),
  wantsReturn: z.boolean(),
  comment: z.string().trim().max(300).optional(),
});

export async function GET() {
  const db = await readDb();
  const feedbacks = [...db.feedbacks].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ feedbacks });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = feedbackSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid feedback payload' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const feedback = await updateDb((db) => {
    const product = db.products.find((p) => p.id === data.productId);
    if (!product) return null;

    const entry: FitFeedback = {
      id: `fb-${Date.now().toString(36)}`,
      orderId: data.orderId,
      productId: product.id,
      productName: product.name,
      sizeOrdered: data.sizeOrdered,
      heightCm: data.heightCm,
      weightKg: data.weightKg,
      preferredFit: data.preferredFit,
      outcome: data.outcome,
      wantsReturn: data.wantsReturn,
      comment: data.comment ?? '',
      createdAt: new Date().toISOString(),
    };

    db.feedbacks.unshift(entry);

    const order = db.orders.find((o) => o.id === data.orderId);
    if (order) {
      order.feedbackSubmitted = true;
    }

    return entry;
  });

  if (!feedback) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  return NextResponse.json({ feedback }, { status: 201 });
}