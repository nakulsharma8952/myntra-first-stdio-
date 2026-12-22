import type { Product } from './types';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getDiscountPct(price: number, mrp: number): number {
  if (mrp <= price || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function getOutfitMatchScore(items: Product[]): {
  score: number;
  label: string;
} {
  if (items.length <= 1) {
    return { score: 72, label: 'Add more pieces to score harmony' };
  }

  const occasions = new Set(items.map((item) => item.occasion));
  const tagCounts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.styleTags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }

  const sharedTags = [...tagCounts.values()].filter((count) => count >= 2).length;
  let score = 74;

  // Same occasion gives big harmony boost
  if (occasions.size === 1) score += 16;
  else if (occasions.size === 2) score += 8;
  else score += 2;

  score += Math.min(8, sharedTags * 3);
  score = Math.min(98, score);

  const label =
    score >= 92
      ? 'Runway-Ready Match'
      : score >= 84
        ? 'Cohesive Styling'
        : 'Bold Mix & Match';

  return { score, label };
}