import { NextRequest, NextResponse } from 'next/server';
import { readDb } from '@/lib/db';
import type { Category, Occasion, Size } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const category = searchParams.get('category') as Category | 'All' | null;
  const occasion = searchParams.get('occasion') as Occasion | 'All' | null;
  const size = searchParams.get('size') as Size | 'All' | null;
  const query = searchParams.get('q')?.trim().toLowerCase() ?? '';
  const minPrice = Number(searchParams.get('minPrice') ?? '0');
  const maxPrice = Number(searchParams.get('maxPrice') ?? '100000');
  const sort = searchParams.get('sort') ?? 'featured';

  const db = await readDb();

  let products = db.products.filter((product) => {
    if (category && category !== 'All' && product.category !== category) {
      return false;
    }
    if (occasion && occasion !== 'All' && product.occasion !== occasion) {
      return false;
    }
    if (size && size !== 'All' && (product.stockBySize[size] ?? 0) <= 0) {
      return false;
    }
    if (!Number.isNaN(minPrice) && product.price < minPrice) {
      return false;
    }
    if (!Number.isNaN(maxPrice) && product.price > maxPrice) {
      return false;
    }
    if (query) {
      const searchable = [
        product.name,
        product.brand,
        product.category,
        product.occasion,
        product.colorName,
        ...product.styleTags,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) return false;
    }
    return true;
  });

  if (sort === 'price-asc') {
    products = [...products].sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    products = [...products].sort((a, b) => b.price - a.price);
  } else if (sort === 'rating') {
    products = [...products].sort((a, b) => b.rating - a.rating);
  }

  return NextResponse.json({
    products,
    total: products.length,
  });
}