'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Ruler, ShoppingBag, Sparkles, Store } from 'lucide-react';
import type { Category, Order, PreferredFit, Product, Size } from '@/lib/types';
import { CatalogView } from '@/components/CatalogView';
import { OutfitBuilderView } from '@/components/OutfitBuilderView';
import { SizeAdvisorModal } from '@/components/SizeAdvisorModal';
import { BagDrawer, type HydratedCartItem } from '@/components/BagDrawer';
import { InsightsView } from '@/components/InsightsView';

type Tab = 'catalog' | 'builder' | 'insights';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<Tab>('catalog');
  const [products, setProducts] = useState<Product[]>([]);
  const [outfitSelection, setOutfitSelection] = useState<Partial<Record<Category, Product>>>({});

  // Cart state
  const [bagOpen, setBagOpen] = useState(false);
  const [cartItems, setCartItems] = useState<HydratedCartItem[]>([]);
  const [cartTotals, setCartTotals] = useState({
    subtotal: 0,
    totalMrp: 0,
    savings: 0,
    count: 0,
  });

  // Fit Profile state
  const [heightCm, setHeightCm] = useState(174);
  const [weightKg, setWeightKg] = useState(70);
  const [preferredFit, setPreferredFit] = useState<PreferredFit>('Regular');
  const [recommendedSize, setRecommendedSize] = useState<Size | null>(null);
  const [advisorProduct, setAdvisorProduct] = useState<Product | null>(null);

  // Insights refresh trigger & toast
  const [insightsRefreshKey, setInsightsRefreshKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const syncCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart');
      if (!res.ok) return;
      const data = (await res.json()) as {
        items: HydratedCartItem[];
        subtotal: number;
        totalMrp: number;
        savings: number;
        count: number;
      };
      setCartItems(data.items);
      setCartTotals({
        subtotal: data.subtotal,
        totalMrp: data.totalMrp,
        savings: data.savings,
        count: data.count,
      });
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    // Load saved fit profile on client only (prevents hydration mismatch)
    try {
      const raw = window.localStorage.getItem('myntra-fit-profile');
      if (raw) {
        const saved = JSON.parse(raw) as {
          heightCm: number;
          weightKg: number;
          preferredFit: PreferredFit;
          recommendedSize: Size;
        };
        setHeightCm(saved.heightCm);
        setWeightKg(saved.weightKg);
        setPreferredFit(saved.preferredFit);
        setRecommendedSize(saved.recommendedSize);
      }
    } catch {
      // ignore invalid storage
    }

    fetch('/api/products')
      .then((res) => res.json())
      .then((data: { products: Product[] }) => setProducts(data.products))
      .catch(() => undefined);

    syncCart();
  }, [syncCart]);

  const outfitSelectionIds = useMemo(
    () =>
      new Set(
        Object.values(outfitSelection)
          .filter((item): item is Product => Boolean(item))
          .map((item) => item.id)
      ),
    [outfitSelection]
  );

  async function handleAddToBag(product: Product, size: Size, confidencePct?: number) {
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        size,
        quantity: 1,
        confidencePct,
      }),
    });
    const data = (await res.json()) as {
      items?: HydratedCartItem[];
      subtotal?: number;
      totalMrp?: number;
      savings?: number;
      count?: number;
      error?: string;
    };
    if (!res.ok) {
      showToast(data.error ?? 'Could not add item to bag.');
      return;
    }
    setCartItems(data.items ?? []);
    setCartTotals({
      subtotal: data.subtotal ?? 0,
      totalMrp: data.totalMrp ?? 0,
      savings: data.savings ?? 0,
      count: data.count ?? 0,
    });
    showToast(`Added ${product.name} (${size}) to Bag!`);
  }

  async function handleAddOutfitToBag(items: Product[]) {
    for (const item of items) {
      const targetSize =
        recommendedSize && item.stockBySize[recommendedSize] > 0
          ? recommendedSize
          : (item.sizes.find((s) => item.stockBySize[s] > 0) ?? 'M');
      await handleAddToBag(item, targetSize);
    }
    setBagOpen(true);
  }

  async function handleUpdateCartQty(id: string, quantity: number) {
    const res = await fetch('/api/cart', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, quantity }),
    });
    if (res.ok) {
      await syncCart();
    }
  }

  async function handleRemoveCartItem(id: string) {
    const res = await fetch(`/api/cart?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      await syncCart();
      showToast('Removed item from bag.');
    }
  }

  function handleTryInOutfit(product: Product) {
    setOutfitSelection((prev) => ({ ...prev, [product.category]: product }));
    showToast(`Added ${product.name} to Outfit Builder!`);
  }

  function handleSaveFitProfile(
    nextHeight: number,
    nextWeight: number,
    nextFit: PreferredFit,
    nextSize: Size
  ) {
    setHeightCm(nextHeight);
    setWeightKg(nextWeight);
    setPreferredFit(nextFit);
    setRecommendedSize(nextSize);
    try {
      window.localStorage.setItem(
        'myntra-fit-profile',
        JSON.stringify({
          heightCm: nextHeight,
          weightKg: nextWeight,
          preferredFit: nextFit,
          recommendedSize: nextSize,
        })
      );
    } catch {
      // ignore storage errors
    }
    showToast(`Fit Profile saved: Size ${nextSize} (${nextFit})`);
  }

  function handleOrderPlaced(_order: Order) {
    setCartItems([]);
    setCartTotals({ subtotal: 0, totalMrp: 0, savings: 0, count: 0 });
    setInsightsRefreshKey((prev) => prev + 1);
  }

  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#eaeaec] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff3f6c] to-[#ff7b54] text-lg font-black text-white shadow-sm">
              M
            </div>
            <div className="leading-tight">
              <p className="text-sm font-black tracking-tight text-[#282c3f]">
                Myntra <span className="text-[#ff3f6c]">Fit Studio</span>
              </p>
              <p className="text-[10px] font-semibold text-[#696b79]">
                Smart Outfits · Confident Sizing
              </p>
            </div>
          </button>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 rounded-full bg-[#f5f5f6] p-1">
            {[
              { id: 'catalog' as const, label: 'Catalog', icon: Store },
              {
                id: 'builder' as const,
                label: `Outfit Builder${outfitSelectionIds.size > 0 ? ` (${outfitSelectionIds.size})` : ''}`,
                icon: Sparkles,
              },
              { id: 'insights' as const, label: 'Insights', icon: BarChart3 },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-white text-[#ff3f6c] shadow-xs'
                      : 'text-[#696b79] hover:text-[#282c3f]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => products[0] && setAdvisorProduct(products[0])}
              className="hidden items-center gap-1.5 rounded-full border border-[#ff3f6c]/30 bg-[#ff3f6c]/5 px-3 py-1.5 text-xs font-bold text-[#ff3f6c] transition hover:bg-[#ff3f6c]/10 sm:inline-flex"
            >
              <Ruler className="h-3.5 w-3.5" />
              {recommendedSize ? `My Fit: ${recommendedSize}` : 'Find My Fit'}
            </button>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-full bg-[#282c3f] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-black"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Bag</span>
              {cartTotals.count > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ff3f6c] px-1 text-[10px] font-black text-white">
                  {cartTotals.count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6">
        {/* Compact Hero Banner */}
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#282c3f] via-[#342a44] to-[#6a1f3d] p-6 text-white shadow-sm md:flex-row md:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold tracking-wider uppercase backdrop-blur-xs">
              <Sparkles className="h-3 w-3 text-[#ff8aa5]" />
              Zero Guesswork Fashion Shopping
            </span>
            <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
              Build Complete Looks. Buy Your Exact Size With Confidence.
            </h1>
            <p className="mt-1.5 text-xs text-white/80 sm:text-sm">
              Mix &amp; match curated pieces, check your personalized Fit Confidence %, share your
              lookbook links, and watch real fit feedback improve sizing accuracy.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              className="rounded-xl bg-[#ff3f6c] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#e62958]"
            >
              Launch Outfit Builder
            </button>
            <button
              type="button"
              onClick={() => products[0] && setAdvisorProduct(products[0])}
              className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              Check Size Advisor
            </button>
          </div>
        </div>

        {/* Active Tab View */}
        {activeTab === 'catalog' && (
          <CatalogView
            onAddToBag={handleAddToBag}
            onTryInOutfit={handleTryInOutfit}
            onOpenSizeAdvisor={(product) => setAdvisorProduct(product)}
            outfitSelectionIds={outfitSelectionIds}
            recommendedSize={recommendedSize}
          />
        )}

        {activeTab === 'builder' && (
          <OutfitBuilderView
            products={products}
            selection={outfitSelection}
            onChangeSelection={setOutfitSelection}
            onAddOutfitToBag={handleAddOutfitToBag}
            onToast={showToast}
          />
        )}

        {activeTab === 'insights' && <InsightsView refreshKey={insightsRefreshKey} />}
      </main>

      {/* Size Advisor Modal */}
      <SizeAdvisorModal
        product={advisorProduct}
        initialHeightCm={heightCm}
        initialWeightKg={weightKg}
        initialFit={preferredFit}
        onClose={() => setAdvisorProduct(null)}
        onSaveProfile={handleSaveFitProfile}
        onAddRecommendedToBag={handleAddToBag}
      />

      {/* Cart & Checkout Drawer */}
      <BagDrawer
        open={bagOpen}
        items={cartItems}
        subtotal={cartTotals.subtotal}
        totalMrp={cartTotals.totalMrp}
        savings={cartTotals.savings}
        defaultHeightCm={heightCm}
        defaultWeightKg={weightKg}
        defaultFit={preferredFit}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveCartItem}
        onOrderPlaced={handleOrderPlaced}
        onFeedbackSubmitted={() => setInsightsRefreshKey((prev) => prev + 1)}
        onToast={showToast}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#282c3f] px-5 py-2.5 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}