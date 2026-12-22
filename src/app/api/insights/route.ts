import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await readDb();
  const productMap = new Map(db.products.map((p) => [p.id, p]));

  const mostSavedOutfits = [...db.outfits]
    .sort((a, b) => b.savesCount - a.savesCount)
    .slice(0, 5)
    .map((outfit) => ({
      id: outfit.id,
      name: outfit.name,
      occasion: outfit.occasion,
      savesCount: outfit.savesCount,
      totalPrice: outfit.totalPrice,
      itemsCount: [outfit.topId, outfit.bottomId, outfit.footwearId, outfit.accessoryId].filter(
        Boolean
      ).length,
      previewColors: [outfit.topId, outfit.bottomId, outfit.footwearId, outfit.accessoryId]
        .map((id) => (id ? productMap.get(id)?.colorHex : undefined))
        .filter((hex): hex is string => Boolean(hex)),
    }));

  const issueCountsMap = new Map<string, number>();
  const productIssueMap = new Map<string, { productName: string; issues: number; returns: number }>();

  for (const fb of db.feedbacks) {
    issueCountsMap.set(fb.outcome, (issueCountsMap.get(fb.outcome) ?? 0) + 1);
    if (fb.outcome !== 'Perfect Fit' || fb.wantsReturn) {
      const existing = productIssueMap.get(fb.productId) ?? {
        productName: fb.productName,
        issues: 0,
        returns: 0,
      };
      if (fb.outcome !== 'Perfect Fit') existing.issues += 1;
      if (fb.wantsReturn) existing.returns += 1;
      productIssueMap.set(fb.productId, existing);
    }
  }

  const sizingIssues = [...issueCountsMap.entries()]
    .map(([label, count]) => ({
      label,
      count,
      percentage: db.feedbacks.length > 0 ? Math.round((count / db.feedbacks.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const productsNeedingAttention = [...productIssueMap.entries()]
    .map(([productId, stats]) => ({ productId, ...stats }))
    .sort((a, b) => b.issues + b.returns - (a.issues + a.returns))
    .slice(0, 4);

  const totalFeedbacks = db.feedbacks.length;
  const perfectCount = db.feedbacks.filter((f) => f.outcome === 'Perfect Fit').length;
  const returnRequests = db.feedbacks.filter((f) => f.wantsReturn).length;
  const totalRevenue = db.orders.reduce((sum, order) => sum + order.totalAmount, 0);

  return NextResponse.json({
    summary: {
      totalProducts: db.products.length,
      totalOutfits: db.outfits.length,
      totalOrders: db.orders.length,
      totalRevenue,
      totalFeedbacks,
      fitAccuracyPct: totalFeedbacks > 0 ? Math.round((perfectCount / totalFeedbacks) * 100) : 0,
      returnRatePct: totalFeedbacks > 0 ? Math.round((returnRequests / totalFeedbacks) * 100) : 0,
    },
    mostSavedOutfits,
    sizingIssues,
    productsNeedingAttention,
    recentFeedbacks: [...db.feedbacks]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6),
  });
}