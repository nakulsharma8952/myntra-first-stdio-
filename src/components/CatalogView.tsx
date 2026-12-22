'use client';

import { useEffect, useState } from 'react';
import {
  Check,
  RotateCcw,
  Ruler,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import type { Category, Occasion, Product, Size } from '@/lib/types';
import { formatINR, getDiscountPct } from '@/lib/utils';
import { GarmentArt } from './GarmentArt';

interface CatalogViewProps {
  onAddToBag: (product: Product, size: Size) => void;
  onTryInOutfit: (product: Product) => void;
  onOpenSizeAdvisor: (product: Product) => void;
  outfitSelectionIds: Set<string>;
  recommendedSize?: Size | null;
}

const CATEGORIES: Array<Category | 'All'> = ['All', 'Top', 'Bottom', 'Footwear', 'Accessory'];
const OCCASIONS: Array<Occasion | 'All'> = ['All', 'Casual', 'Ethnic', 'Party', 'Office'];
const SIZES: Array<Size | 'All'> = ['All', 'S', 'M', 'L', 'XL'];

export function CatalogView({
  onAddToBag,
  onTryInOutfit,
  onOpenSizeAdvisor,
  outfitSelectionIds,
  recommendedSize,
}: CatalogViewProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [occasion, setOccasion] = useState<Occasion | 'All'>('All');
  const [size, setSize] = useState<Size | 'All'>('All');
  const [maxPrice, setMaxPrice] = useState(4000);
  const [sort, setSort] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, Size>>({});

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams();
        if (category !== 'All') params.set('category', category);
        if (occasion !== 'All') params.set('occasion', occasion);
        if (size !== 'All') params.set('size', size);
        if (search.trim()) params.set('q', search.trim());
        params.set('maxPrice', String(maxPrice));
        params.set('sort', sort);

        const res = await fetch(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Failed to load catalog');
        const data = (await res.json()) as { products: Product[] };
        setProducts(data.products);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError('Could not load products right now.');
        }
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [category, occasion, size, search, maxPrice, sort]);

  function resetFilters() {
    setSearch('');
    setCategory('All');
    setOccasion('All');
    setSize('All');
    setMaxPrice(4000);
    setSort('featured');
  }

  function getActiveSize(product: Product): Size {
    const chosen = selectedSizes[product.id];
    if (chosen && product.stockBySize[chosen] > 0) return chosen;
    if (recommendedSize && product.stockBySize[recommendedSize] > 0) return recommendedSize;
    return product.sizes.find((s) => product.stockBySize[s] > 0) ?? 'M';
  }

  const hasActiveFilters =
    search.trim() !== '' ||
    category !== 'All' ||
    occasion !== 'All' ||
    size !== 'All' ||
    maxPrice < 4000;

  return (
    <section className="space-y-6">
      {/* Smart Filter Bar */}
      <div className="rounded-2xl border border-[#eaeaec] bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94969f]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search kurtas, linen shirts, sneakers, colors, brands..."
              className="w-full rounded-xl border border-[#eaeaec] bg-[#f5f5f6] py-2.5 pl-10 pr-4 text-sm text-[#282c3f] outline-none transition focus:border-[#ff3f6c] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-[#eaeaec] bg-[#f5f5f6] px-3 py-2 text-xs font-semibold text-[#282c3f]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff3f6c]" />
              <span>Sort:</span>
              <select
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'rating')
                }
                className="bg-transparent font-semibold text-[#282c3f] outline-none"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low → High</option>
                <option value="price-desc">Price: High → Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#ff3f6c]/30 bg-[#ff3f6c]/5 px-3 py-2 text-xs font-semibold text-[#ff3f6c] transition hover:bg-[#ff3f6c]/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Category + Occasion + Size + Budget */}
        <div className="mt-4 grid gap-4 border-t border-[#f0f0f2] pt-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold tracking-wider text-[#696b79] uppercase">Category</p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    category === item
                      ? 'bg-[#282c3f] text-white'
                      : 'bg-[#f5f5f6] text-[#282c3f] hover:bg-[#eaeaec]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold tracking-wider text-[#696b79] uppercase">Occasion</p>
            <div className="flex flex-wrap gap-1.5">
              {OCCASIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setOccasion(item)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    occasion === item
                      ? 'bg-[#ff3f6c] text-white'
                      : 'bg-[#f5f5f6] text-[#282c3f] hover:bg-[#eaeaec]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold tracking-wider text-[#696b79] uppercase">
              Available Size
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SIZES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSize(item)}
                  className={`min-w-[38px] rounded-full border px-2.5 py-1 text-xs font-bold transition ${
                    size === item
                      ? 'border-[#ff3f6c] bg-[#ff3f6c]/10 text-[#ff3f6c]'
                      : 'border-[#eaeaec] bg-white text-[#282c3f] hover:border-[#282c3f]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold tracking-wider text-[#696b79] uppercase">
                Max Budget
              </p>
              <span className="text-xs font-extrabold text-[#ff3f6c]">{formatINR(maxPrice)}</span>
            </div>
            <input
              type="range"
              min={1000}
              max={4000}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-medium text-[#94969f]">
              <span>₹1,000</span>
              <span>₹2,500</span>
              <span>₹4,000</span>
            </div>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#696b79]">
          Showing <span className="font-extrabold text-[#282c3f]">{products.length}</span> curated
          styles
        </p>
        {recommendedSize && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" />
            Your saved fit: <strong className="font-extrabold">{recommendedSize}</strong>
          </span>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl border border-[#eaeaec] bg-white p-3"
            >
              <div className="aspect-[4/4.2] w-full rounded-xl bg-[#f0f0f2]" />
              <div className="mt-3 h-4 w-2/3 rounded bg-[#f0f0f2]" />
              <div className="mt-2 h-3 w-full rounded bg-[#f0f0f2]" />
              <div className="mt-4 h-9 w-full rounded-lg bg-[#f0f0f2]" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d4d5d9] bg-white px-6 py-16 text-center">
          <p className="text-base font-bold text-[#282c3f]">No matching pieces found</p>
          <p className="mt-1 text-sm text-[#696b79]">
            Try increasing your budget or clearing one of the filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-[#ff3f6c] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#e62958]"
          >
            Show All Styles
          </button>
        </div>
      ) : (
        /* Product Grid */
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => {
            const discount = getDiscountPct(product.price, product.mrp);
            const activeSize = getActiveSize(product);
            const isInOutfit = outfitSelectionIds.has(product.id);

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#eaeaec] bg-white p-3 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[#ff3f6c]/40 hover:shadow-md"
              >
                <div className="relative">
                  <GarmentArt product={product} />
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#282c3f] shadow-xs">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {product.rating}
                  </span>
                </div>

                <div className="mt-3 flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-extrabold tracking-wider text-[#696b79] uppercase">
                      {product.brand}
                    </span>
                    <span className="text-[10px] font-bold text-[#ff3f6c]">{product.category}</span>
                  </div>

                  <h3 className="mt-1 line-clamp-1 text-sm font-bold text-[#282c3f]">
                    {product.name}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[#696b79]">{product.fitNote}</p>

                  {/* Price Row */}
                  <div className="mt-2.5 flex items-baseline gap-2">
                    <span className="text-base font-extrabold text-[#282c3f]">
                      {formatINR(product.price)}
                    </span>
                    {discount > 0 && (
                      <>
                        <span className="text-xs text-[#94969f] line-through">
                          {formatINR(product.mrp)}
                        </span>
                        <span className="text-xs font-bold text-[#ff905a]">({discount}% OFF)</span>
                      </>
                    )}
                  </div>

                  {/* Size Selector */}
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex gap-1">
                      {product.sizes.map((s) => {
                        const outOfStock = (product.stockBySize[s] ?? 0) <= 0;
                        const selected = activeSize === s && !outOfStock;
                        return (
                          <button
                            key={s}
                            type="button"
                            disabled={outOfStock}
                            onClick={() =>
                              setSelectedSizes((prev) => ({ ...prev, [product.id]: s }))
                            }
                            className={`h-7 w-7 rounded-lg border text-[11px] font-bold transition ${
                              outOfStock
                                ? 'cursor-not-allowed border-[#f0f0f2] bg-[#fafafa] text-[#c2c4cc] line-through'
                                : selected
                                  ? 'border-[#ff3f6c] bg-[#ff3f6c] text-white'
                                  : 'border-[#eaeaec] bg-white text-[#282c3f] hover:border-[#282c3f]'
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenSizeAdvisor(product)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#ff3f6c] transition hover:bg-[#ff3f6c]/10"
                    >
                      <Ruler className="h-3.5 w-3.5" />
                      Fit Check
                    </button>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-3.5 grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => onTryInOutfit(product)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        isInOutfit
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-[#282c3f]/15 bg-[#f5f5f6] text-[#282c3f] hover:border-[#282c3f]'
                      }`}
                    >
                      {isInOutfit ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          In Outfit
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-[#ff3f6c]" />
                          Style It
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onAddToBag(product, activeSize)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ff3f6c] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#e62958]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Add ({activeSize})
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}