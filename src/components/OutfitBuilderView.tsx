'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Heart,
  ShoppingBag,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { Category, Occasion, Outfit, Product } from '@/lib/types';
import { formatINR, getOutfitMatchScore } from '@/lib/utils';
import { GarmentArt } from './GarmentArt';

interface HydratedOutfit extends Outfit {
  top: Product | null;
  bottom: Product | null;
  footwear: Product | null;
  accessory: Product | null;
}

interface OutfitBuilderViewProps {
  products: Product[];
  selection: Partial<Record<Category, Product>>;
  onChangeSelection: (next: Partial<Record<Category, Product>>) => void;
  onAddOutfitToBag: (items: Product[]) => void;
  onToast: (message: string) => void;
}

const SLOTS: Category[] = ['Top', 'Bottom', 'Footwear', 'Accessory'];
const OCCASIONS: Occasion[] = ['Casual', 'Ethnic', 'Party', 'Office'];

export function OutfitBuilderView({
  products,
  selection,
  onChangeSelection,
  onAddOutfitToBag,
  onToast,
}: OutfitBuilderViewProps) {
  const [activeSlot, setActiveSlot] = useState<Category>('Top');
  const [outfitName, setOutfitName] = useState('');
  const [outfitOccasion, setOutfitOccasion] = useState<Occasion>('Casual');
  const [saving, setSaving] = useState(false);
  const [savedOutfits, setSavedOutfits] = useState<HydratedOutfit[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadOutfits = useCallback(async () => {
    try {
      const res = await fetch('/api/outfits');
      if (!res.ok) return;
      const data = (await res.json()) as { outfits: HydratedOutfit[] };
      setSavedOutfits(data.outfits);
    } catch {
      // silent fallback
    }
  }, []);

  useEffect(() => {
    loadOutfits();
  }, [loadOutfits]);

  const selectedItems = SLOTS.map((slot) => selection[slot]).filter(
    (item): item is Product => Boolean(item)
  );
  const totalPrice = selectedItems.reduce((sum, item) => sum + item.price, 0);
  const totalMrp = selectedItems.reduce((sum, item) => sum + item.mrp, 0);
  const harmony = getOutfitMatchScore(selectedItems);

  const slotOptions = products.filter((p) => p.category === activeSlot);

  function autoStyle(targetOccasion: Occasion) {
    const next: Partial<Record<Category, Product>> = {};
    for (const slot of SLOTS) {
      const pool = products.filter((p) => p.category === slot);
      const exactMatch = pool.find((p) => p.occasion === targetOccasion);
      const fallback = pool[0];
      if (exactMatch) next[slot] = exactMatch;
      else if (fallback) next[slot] = fallback;
    }
    setOutfitOccasion(targetOccasion);
    if (!outfitName.trim()) {
      setOutfitName(`${targetOccasion} Smart Edit`);
    }
    onChangeSelection(next);
    onToast(`Auto-styled a cohesive ${targetOccasion} look!`);
  }

  function removeSlot(slot: Category) {
    const next = { ...selection };
    delete next[slot];
    onChangeSelection(next);
  }

  async function handleSaveOutfit() {
    if (selectedItems.length < 2) {
      onToast('Select at least 2 items to save an outfit.');
      return;
    }
    const cleanName = outfitName.trim() || `${outfitOccasion} Look #${savedOutfits.length + 1}`;

    try {
      setSaving(true);
      const res = await fetch('/api/outfits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          occasion: outfitOccasion,
          topId: selection.Top?.id,
          bottomId: selection.Bottom?.id,
          footwearId: selection.Footwear?.id,
          accessoryId: selection.Accessory?.id,
          createdBy: 'You',
        }),
      });
      const data = (await res.json()) as { outfit?: HydratedOutfit; error?: string };
      if (!res.ok) {
        onToast(data.error ?? 'Could not save outfit.');
        return;
      }
      setOutfitName('');
      onToast(`Saved "${cleanName}" to your Lookbook!`);
      await loadOutfits();
    } finally {
      setSaving(false);
    }
  }

  async function handleIncrementSave(id: string) {
    const res = await fetch(`/api/outfits/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save' }),
    });
    if (res.ok) {
      onToast('Added to favorites!');
      await loadOutfits();
    }
  }

  async function handleDeleteOutfit(id: string) {
    const res = await fetch(`/api/outfits/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Outfit removed from Lookbook.');
      await loadOutfits();
    }
  }

  async function handleCopyLink(id: string) {
    const url = `${window.location.origin}/outfit/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      onToast('Shareable outfit link copied!');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      onToast(`Share URL: /outfit/${id}`);
    }
  }

  function handleLoadOutfit(outfit: HydratedOutfit) {
    const next: Partial<Record<Category, Product>> = {};
    if (outfit.top) next.Top = outfit.top;
    if (outfit.bottom) next.Bottom = outfit.bottom;
    if (outfit.footwear) next.Footwear = outfit.footwear;
    if (outfit.accessory) next.Accessory = outfit.accessory;
    setOutfitOccasion(outfit.occasion);
    setOutfitName(`${outfit.name} Remix`);
    onChangeSelection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    onToast(`Loaded "${outfit.name}" into builder.`);
  }

  return (
    <section className="space-y-8">
      {/* Builder Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Lookbook Canvas */}
        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#282c3f]">Mix-and-Match Canvas</h2>
              <p className="text-xs text-[#696b79]">
                Combine Top + Bottom + Footwear + Accessory for a complete look.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ff3f6c]/25 bg-[#ff3f6c]/5 px-3 py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#ff3f6c]" />
              <span className="text-xs font-extrabold text-[#ff3f6c]">{harmony.score}% Match</span>
              <span className="hidden text-[11px] font-semibold text-[#696b79] sm:inline">
                · {harmony.label}
              </span>
            </div>
          </div>

          {/* Smart Auto-Style Pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-[#fafafa] p-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#282c3f]">
              <Wand2 className="h-3.5 w-3.5 text-[#ff3f6c]" />
              Auto-Style:
            </span>
            {OCCASIONS.map((occ) => (
              <button
                key={occ}
                type="button"
                onClick={() => autoStyle(occ)}
                className="rounded-full border border-[#eaeaec] bg-white px-3 py-1 text-xs font-semibold text-[#282c3f] transition hover:border-[#ff3f6c] hover:text-[#ff3f6c]"
              >
                {occ}
              </button>
            ))}
          </div>

          {/* 4 Slots */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {SLOTS.map((slot) => {
              const item = selection[slot];
              const isActive = activeSlot === slot;
              return (
                <div
                  key={slot}
                  onClick={() => setActiveSlot(slot)}
                  className={`cursor-pointer rounded-2xl border p-3 transition ${
                    isActive
                      ? 'border-[#ff3f6c] bg-[#ff3f6c]/[0.02] ring-1 ring-[#ff3f6c]/20'
                      : 'border-[#eaeaec] bg-white hover:border-[#282c3f]/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold tracking-wider text-[#696b79] uppercase">
                      {slot}
                    </span>
                    {item && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSlot(slot);
                        }}
                        className="rounded-md p-1 text-[#94969f] transition hover:bg-rose-50 hover:text-rose-600"
                        title="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {item ? (
                    <div className="mt-2.5 flex items-center gap-3">
                      <GarmentArt product={item} compact />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold text-[#ff3f6c] uppercase">
                          {item.brand}
                        </p>
                        <p className="truncate text-sm font-bold text-[#282c3f]">{item.name}</p>
                        <p className="mt-0.5 text-xs font-extrabold text-[#282c3f]">
                          {formatINR(item.price)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2.5 flex h-20 items-center justify-center rounded-xl border border-dashed border-[#d4d5d9] bg-[#fafafa] text-xs font-semibold text-[#696b79]">
                      + Click to pick a {slot}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Combined Price & Save Form */}
          <div className="mt-5 rounded-2xl border border-[#eaeaec] bg-[#fafafa] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#696b79]">
                  Combined Price ({selectedItems.length} / 4 items)
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-[#282c3f]">
                    {formatINR(totalPrice)}
                  </span>
                  {totalMrp > totalPrice && (
                    <span className="text-xs font-bold text-emerald-600">
                      Save {formatINR(totalMrp - totalPrice)}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={selectedItems.length === 0}
                onClick={() => onAddOutfitToBag(selectedItems)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#282c3f] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShoppingBag className="h-4 w-4" />
                Add Look to Bag
              </button>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={outfitName}
                onChange={(e) => setOutfitName(e.target.value)}
                placeholder="Name your outfit (e.g. Diwali Cocktail Glam)"
                className="rounded-xl border border-[#eaeaec] bg-white px-3.5 py-2.5 text-xs font-medium text-[#282c3f] outline-none focus:border-[#ff3f6c] sm:col-span-6"
              />
              <select
                value={outfitOccasion}
                onChange={(e) => setOutfitOccasion(e.target.value as Occasion)}
                className="rounded-xl border border-[#eaeaec] bg-white px-3 py-2.5 text-xs font-semibold text-[#282c3f] outline-none focus:border-[#ff3f6c] sm:col-span-3"
              >
                {OCCASIONS.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={saving || selectedItems.length < 2}
                onClick={handleSaveOutfit}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ff3f6c] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#e62958] disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-3"
              >
                <Bookmark className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Look'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Slot Item Picker */}
        <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#282c3f]">Pick a {activeSlot}</h3>
            <div className="flex gap-1">
              {SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setActiveSlot(slot)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    activeSlot === slot
                      ? 'bg-[#282c3f] text-white'
                      : 'bg-[#f5f5f6] text-[#696b79] hover:text-[#282c3f]'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {slotOptions.map((product) => {
              const isSelected = selection[activeSlot]?.id === product.id;
              return (
                <div
                  key={product.id}
                  onClick={() => onChangeSelection({ ...selection, [activeSlot]: product })}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                    isSelected
                      ? 'border-[#ff3f6c] bg-[#ff3f6c]/5'
                      : 'border-[#eaeaec] hover:border-[#282c3f]/30'
                  }`}
                >
                  <GarmentArt product={product} compact />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold text-[#696b79] uppercase">
                        {product.brand}
                      </span>
                      <span className="rounded-full bg-[#f5f5f6] px-2 py-0.5 text-[10px] font-semibold text-[#282c3f]">
                        {product.occasion}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-bold text-[#282c3f]">
                      {product.name}
                    </p>
                    <p className="text-xs font-extrabold text-[#282c3f]">
                      {formatINR(product.price)}
                    </p>
                  </div>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-[#ff3f6c] bg-[#ff3f6c] text-white'
                        : 'border-[#d4d5d9] text-[#696b79]'
                    }`}
                  >
                    {isSelected ? <Check className="h-4 w-4" /> : '+'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Saved Lookbook Gallery */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-[#282c3f]">Saved Lookbook</h3>
            <p className="text-xs text-[#696b79]">
              Copy a shareable link or remix any community look.
            </p>
          </div>
          <span className="rounded-full bg-[#f5f5f6] px-3 py-1 text-xs font-bold text-[#282c3f]">
            {savedOutfits.length} Looks
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {savedOutfits.map((outfit) => {
            const pieces = [outfit.top, outfit.bottom, outfit.footwear, outfit.accessory].filter(
              (p): p is Product => Boolean(p)
            );
            return (
              <article
                key={outfit.id}
                className="flex flex-col rounded-2xl border border-[#eaeaec] bg-white p-4 shadow-xs transition hover:border-[#ff3f6c]/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[#ff3f6c]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#ff3f6c] uppercase">
                      {outfit.occasion}
                    </span>
                    <h4 className="mt-1.5 text-sm font-extrabold text-[#282c3f]">{outfit.name}</h4>
                    <p className="text-[11px] text-[#696b79]">by {outfit.createdBy}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleIncrementSave(outfit.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#eaeaec] px-2.5 py-1 text-xs font-bold text-[#282c3f] transition hover:border-[#ff3f6c] hover:text-[#ff3f6c]"
                  >
                    <Heart className="h-3.5 w-3.5 fill-[#ff3f6c] text-[#ff3f6c]" />
                    {outfit.savesCount}
                  </button>
                </div>

                {/* Color Strip Preview */}
                <div className="mt-3 flex gap-1.5">
                  {pieces.map((p) => (
                    <div key={p.id} className="flex-1">
                      <GarmentArt product={p} compact />
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#f0f0f2] pt-3">
                  <span className="text-sm font-extrabold text-[#282c3f]">
                    {formatINR(outfit.totalPrice)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLoadOutfit(outfit)}
                      className="rounded-lg bg-[#f5f5f6] px-2.5 py-1.5 text-[11px] font-bold text-[#282c3f] transition hover:bg-[#eaeaec]"
                    >
                      Remix
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyLink(outfit.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#ff3f6c]/30 bg-[#ff3f6c]/5 px-2.5 py-1.5 text-[11px] font-bold text-[#ff3f6c] transition hover:bg-[#ff3f6c]/10"
                    >
                      {copiedId === outfit.id ? (
                        <>
                          <Check className="h-3 w-3" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Share
                        </>
                      )}
                    </button>
                    <Link
                      href={`/outfit/${outfit.id}`}
                      className="rounded-lg border border-[#eaeaec] p-1.5 text-[#696b79] transition hover:text-[#282c3f]"
                      title="Open shareable page"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    {!outfit.id.startsWith('outfit-seed-') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteOutfit(outfit.id)}
                        className="rounded-lg p-1.5 text-[#94969f] transition hover:bg-rose-50 hover:text-rose-600"
                        title="Delete outfit"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}