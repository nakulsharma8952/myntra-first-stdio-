import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { readDb, updateDb } from '@/lib/db';
import type { Outfit, Product } from '@/lib/types';

export const dynamic = 'force-dynamic';

const createOutfitSchema = z.object({
  name: z.string().trim().min(2, 'Outfit name must be at least 2 characters').max(60),
  occasion: z.enum(['Casual', 'Ethnic', 'Party', 'Office']),
  topId: z.string().optional(),
  bottomId: z.string().optional(),
  footwearId: z.string().optional(),
  accessoryId: z.string().optional(),
  createdBy: z.string().trim().min(1).max(30).optional(),
});

function hydrateOutfit(outfit: Outfit, productMap: Map<string, Product>) {
  return {
    ...outfit,
    top: outfit.topId ? productMap.get(outfit.topId) ?? null : null,
    bottom: outfit.bottomId ? productMap.get(outfit.bottomId) ?? null : null,
    footwear: outfit.footwearId ? productMap.get(outfit.footwearId) ?? null : null,
    accessory: outfit.accessoryId ? productMap.get(outfit.accessoryId) ?? null : null,
  };
}

export async function GET() {
  const db = await readDb();
  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const outfits = [...db.outfits]
    .sort((a, b) => b.savesCount - a.savesCount)
    .map((outfit) => hydrateOutfit(outfit, productMap));

  return NextResponse.json({ outfits });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createOutfitSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid outfit payload' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const selectedIds = [data.topId, data.bottomId, data.footwearId, data.accessoryId].filter(
    (id): id is string => Boolean(id)
  );

  if (selectedIds.length < 2) {
    return NextResponse.json(
      { error: 'Select at least 2 items to save an outfit' },
      { status: 400 }
    );
  }

  const created = await updateDb((db) => {
    const productMap = new Map(db.products.map((p) => [p.id, p]));
    const resolvedProducts = selectedIds
      .map((id) => productMap.get(id))
      .filter((p): p is Product => Boolean(p));

    if (resolvedProducts.length < 2) {
      return null;
    }

    const totalPrice = resolvedProducts.reduce((sum, p) => sum + p.price, 0);

    const newOutfit: Outfit = {
      id: `outfit-${Date.now().toString(36)}`,
      name: data.name,
      occasion: data.occasion,
      topId: data.topId,
      bottomId: data.bottomId,
      footwearId: data.footwearId,
      accessoryId: data.accessoryId,
      totalPrice,
      savesCount: 1,
      createdBy: data.createdBy ?? 'Guest Stylist',
      createdAt: new Date().toISOString(),
    };

    db.outfits.unshift(newOutfit);
    return hydrateOutfit(newOutfit, productMap);
  });

  if (!created) {
    return NextResponse.json({ error: 'Invalid product IDs selected' }, { status: 400 });
  }

  return NextResponse.json({ outfit: created }, { status: 201 });
}