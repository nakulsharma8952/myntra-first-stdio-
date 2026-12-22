'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Heart,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import type { FitFeedback, Order } from '@/lib/types';
import { formatINR } from '@/lib/utils';

interface InsightsPayload {
  summary: {
    totalProducts: number;
    totalOutfits: number;
    totalOrders: number;
    totalRevenue: number;
    totalFeedbacks: number;
    fitAccuracyPct: number;
    returnRatePct: number;
  };
  mostSavedOutfits: Array<{
    id: string;
    name: string;
    occasion: string;
    savesCount: number;
    totalPrice: number;
    itemsCount: number;
    previewColors: string[];
  }>;
  sizingIssues: Array<{
    label: string;
    count: number;
    percentage: number;
  }>;
  productsNeedingAttention: Array<{
    productId: string;
    productName: string;
    issues: number;
    returns: number;
  }>;
  recentFeedbacks: FitFeedback[];
}

export function InsightsView({ refreshKey }: { refreshKey: number }) {
  const [data, setData] = useState<InsightsPayload | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [insRes, ordRes] = await Promise.all([
        fetch('/api/insights'),
        fetch('/api/orders'),
      ]);
      if (insRes.ok) {
        setData((await insRes.json()) as InsightsPayload);
      }
      if (ordRes.ok) {
        const ordJson = (await ordRes.json()) as { orders: Order[] };
        setOrders(ordJson.orders);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll, refreshKey]);

  if (loading && !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-white p-5" />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Could not load Store Insights.
      </div>
    );
  }

  const { summary } = data;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#282c3f]">Store Insights Dashboard</h2>
          <p className="text-xs text-[#696b79]">
            Live analytics powered by saved Lookbook outfits, orders, and post-order fit feedback.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchAll}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#eaeaec] bg-white px-3.5 py-2 text-xs font-bold text-[#282c3f] transition hover:border-[#ff3f6c] hover:text-[#ff3f6c]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Live Data
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#696b79]">
            <span className="text-xs font-bold">Total Orders</span>
            <ShoppingBag className="h-4 w-4 text-[#ff3f6c]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#282c3f]">{summary.totalOrders}</p>
          <p className="mt-1 text-xs font-semibold text-emerald-600">
            {formatINR(summary.totalRevenue)} revenue
          </p>
        </div>

        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#696b79]">
            <span className="text-xs font-bold">Perfect Fit Rate</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#282c3f]">{summary.fitAccuracyPct}%</p>
          <p className="mt-1 text-xs text-[#696b79]">
            from {summary.totalFeedbacks} feedback entries
          </p>
        </div>

        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#696b79]">
            <span className="text-xs font-bold">Return Risk</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#282c3f]">{summary.returnRatePct}%</p>
          <p className="mt-1 text-xs text-[#696b79]">flagged for exchange / return</p>
        </div>

        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#696b79]">
            <span className="text-xs font-bold">Saved Outfits</span>
            <TrendingUp className="h-4 w-4 text-[#ff3f6c]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#282c3f]">{summary.totalOutfits}</p>
          <p className="mt-1 text-xs text-[#696b79]">across {summary.totalProducts} catalog items</p>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Most-Saved Outfits */}
        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 fill-[#ff3f6c] text-[#ff3f6c]" />
            <h3 className="text-base font-extrabold text-[#282c3f]">Most-Saved Outfits</h3>
          </div>
          <div className="mt-4 space-y-3">
            {data.mostSavedOutfits.map((outfit, idx) => (
              <div
                key={outfit.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#f0f0f2] bg-[#fafafa] p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#282c3f] text-xs font-extrabold text-white">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#282c3f]">{outfit.name}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="rounded bg-[#ff3f6c]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#ff3f6c] uppercase">
                        {outfit.occasion}
                      </span>
                      <div className="flex -space-x-1">
                        {outfit.previewColors.map((hex, i) => (
                          <span
                            key={`${outfit.id}-${i}`}
                            className="h-3.5 w-3.5 rounded-full border border-white"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold text-[#696b79]">
                        {formatINR(outfit.totalPrice)}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#282c3f] shadow-xs">
                  <Heart className="h-3 w-3 fill-[#ff3f6c] text-[#ff3f6c]" />
                  {outfit.savesCount}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Sizing Issues */}
        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#ff3f6c]" />
            <h3 className="text-base font-extrabold text-[#282c3f]">Top Sizing Feedback</h3>
          </div>
          <div className="mt-4 space-y-3.5">
            {data.sizingIssues.map((issue) => {
              const isPerfect = issue.label === 'Perfect Fit';
              return (
                <div key={issue.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#282c3f]">{issue.label}</span>
                    <span className="font-semibold text-[#696b79]">
                      {issue.count} ({issue.percentage}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f0f0f2]">
                    <div
                      className={`h-full rounded-full ${
                        isPerfect ? 'bg-emerald-500' : 'bg-[#ff3f6c]'
                      }`}
                      style={{ width: `${issue.percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {data.productsNeedingAttention.length > 0 && (
            <div className="mt-5 border-t border-[#f0f0f2] pt-4">
              <p className="text-[11px] font-extrabold tracking-wider text-[#696b79] uppercase">
                Products Needing Size-Chart Attention
              </p>
              <div className="mt-2.5 space-y-2">
                {data.productsNeedingAttention.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-[#282c3f]">{item.productName}</span>
                    <span className="font-semibold text-amber-800">
                      {item.issues} issue · {item.returns} return
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Feedback + Orders */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs">
          <h3 className="text-base font-extrabold text-[#282c3f]">Recent Fit Feedback</h3>
          <div className="mt-4 space-y-3">
            {data.recentFeedbacks.map((fb) => (
              <div key={fb.id} className="rounded-xl border border-[#f0f0f2] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#282c3f]">{fb.productName}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      fb.outcome === 'Perfect Fit'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {fb.outcome}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#696b79]">
                  Size {fb.sizeOrdered} · {fb.heightCm} cm / {fb.weightKg} kg · {fb.preferredFit}
                </p>
                {fb.comment && (
                  <p className="mt-1.5 text-xs font-medium text-[#282c3f]">“{fb.comment}”</p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-emerald-600" />
            <h3 className="text-base font-extrabold text-[#282c3f]">Recent Orders</h3>
          </div>
          {orders.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-[#d4d5d9] bg-[#fafafa] p-6 text-center text-xs text-[#696b79]">
              No orders placed yet. Add items to your Bag and complete a mock checkout!
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {orders.map((order) => (
                <div key={order.id} className="rounded-xl border border-[#f0f0f2] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#282c3f]">{order.id}</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {order.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#696b79]">
                    {order.customerName} · {order.items.length} item(s) ·{' '}
                    <strong className="text-[#282c3f]">{formatINR(order.totalAmount)}</strong>
                  </p>
                  <p className="mt-1 text-[10px] font-semibold text-[#ff3f6c]">
                    {order.feedbackSubmitted ? 'Fit Feedback Submitted ✓' : 'Awaiting Fit Feedback'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}