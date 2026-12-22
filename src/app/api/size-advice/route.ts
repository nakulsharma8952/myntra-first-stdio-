import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { readDb } from '@/lib/db';
import { calculateSizeAdvice } from '@/lib/sizeAdvisor';

export const dynamic = 'force-dynamic';

const adviceSchema = z.object({
  heightCm: z.number().min(130).max(220),
  weightKg: z.number().min(35).max(160),
  preferredFit: z.enum(['Slim', 'Regular', 'Relaxed']),
  productId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = adviceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid body measurements' },
      { status: 400 }
    );
  }

  const db = await readDb();
  const product = parsed.data.productId
    ? db.products.find((p) => p.id === parsed.data.productId)
    : undefined;

  const advice = calculateSizeAdvice(
    parsed.data.heightCm,
    parsed.data.weightKg,
    parsed.data.preferredFit,
    product,
    db.feedbacks
  );

  return NextResponse.json({
    advice,
    product: product ? { id: product.id, name: product.name, fitNote: product.fitNote } : null,
  });
}