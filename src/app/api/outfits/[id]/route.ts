import { NextRequest, NextResponse } from 'next/server';
import { readDb, updateDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const db = await readDb();
  const outfit = db.outfits.find((item) => item.id === id);

  if (!outfit) {
    return NextResponse.json({ error: 'Outfit not found' }, { status: 404 });
  }

  const productMap = new Map(db.products.map((p) => [p.id, p]));
  return NextResponse.json({
    outfit: {
      ...outfit,
      top: outfit.topId ? productMap.get(outfit.topId) ?? null : null,
      bottom: outfit.bottomId ? productMap.get(outfit.bottomId) ?? null : null,
      footwear: outfit.footwearId ? productMap.get(outfit.footwearId) ?? null : null,
      accessory: outfit.accessoryId ? productMap.get(outfit.accessoryId) ?? null : null,
    },
  });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));

  const updated = await updateDb((db) => {
    const outfit = db.outfits.find((item) => item.id === id);
    if (!outfit) return null;

    if (body.action === 'save') {
      outfit.savesCount += 1;
    }
    return outfit;
  });

  if (!updated) {
    return NextResponse.json({ error: 'Outfit not found' }, { status: 404 });
  }

  return NextResponse.json({ outfit: updated });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const deleted = await updateDb((db) => {
    const idx = db.outfits.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    db.outfits.splice(idx, 1);
    return true;
  });

  if (!deleted) {
    return NextResponse.json({ error: 'Outfit not found' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}