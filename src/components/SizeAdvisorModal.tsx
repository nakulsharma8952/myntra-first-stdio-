'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { PreferredFit, Product, Size } from '@/lib/types';
import type { SizeAdvice } from '@/lib/sizeAdvisor';
import { formatINR } from '@/lib/utils';
import { GarmentArt } from './GarmentArt';

interface SizeAdvisorModalProps {
  product: Product | null;
  initialHeightCm: number;
  initialWeightKg: number;
  initialFit: PreferredFit;
  onClose: () => void;
  onSaveProfile: (
    heightCm: number,
    weightKg: number,
    preferredFit: PreferredFit,
    size: Size
  ) => void;
  onAddRecommendedToBag: (product: Product, size: Size, confidencePct: number) => void;
}

const FIT_OPTIONS: Array<{ value: PreferredFit; desc: string }> = [
  { value: 'Slim', desc: 'Tailored & snug' },
  { value: 'Regular', desc: 'Classic everyday' },
  { value: 'Relaxed', desc: 'Roomy & airy' },
];

export function SizeAdvisorModal({
  product,
  initialHeightCm,
  initialWeightKg,
  initialFit,
  onClose,
  onSaveProfile,
  onAddRecommendedToBag,
}: SizeAdvisorModalProps) {
  const [heightCm, setHeightCm] = useState(initialHeightCm);
  const [weightKg, setWeightKg] = useState(initialWeightKg);
  const [preferredFit, setPreferredFit] = useState<PreferredFit>(initialFit);
  const [advice, setAdvice] = useState<SizeAdvice | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setHeightCm(initialHeightCm);
    setWeightKg(initialWeightKg);
    setPreferredFit(initialFit);
  }, [initialHeightCm, initialWeightKg, initialFit, product?.id]);

  useEffect(() => {
    if (!product) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/size-advice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            heightCm,
            weightKg,
            preferredFit,
            productId: product.id,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { advice: SizeAdvice };
        setAdvice(data.advice);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setAdvice(null);
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [product, heightCm, weightKg, preferredFit]);

  if (!product) return null;

  const conf = advice?.confidencePct ?? 0;
  const barColor =
    conf >= 88 ? 'bg-emerald-500' : conf >= 78 ? 'bg-amber-500' : 'bg-rose-500';
  const badgeColor =
    conf >= 88
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : conf >= 78
        ? 'border-amber-200 bg-amber-50 text-amber-700'
        : 'border-rose-200 bg-rose-50 text-rose-700';

  const isRecommendedOutOfStock =
    advice ? (product.stockBySize[advice.recommendedSize] ?? 0) <= 0 : false;

  function handleSaveOnly() {
    if (!advice) return;
    onSaveProfile(heightCm, weightKg, preferredFit, advice.recommendedSize);
    onClose();
  }

  function handleAddToBag() {
    if (!product || !advice || isRecommendedOutOfStock) return;
    onSaveProfile(heightCm, weightKg, preferredFit, advice.recommendedSize);
    onAddRecommendedToBag(product, advice.recommendedSize, advice.confidencePct);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full border border-[#eaeaec] p-2 text-[#696b79] transition hover:border-[#282c3f] hover:text-[#282c3f]"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#ff3f6c] uppercase">
          <Ruler className="h-4 w-4" />
          Smart Size &amp; Fit Confidence Advisor
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[#eaeaec] bg-[#fafafa] p-3">
          <GarmentArt product={product} compact />
          <div className="min-w-0 flex-1 pr-6">
            <p className="text-[10px] font-extrabold text-[#696b79] uppercase">{product.brand}</p>
            <h2 className="truncate text-sm font-extrabold text-[#282c3f] sm:text-base">
              {product.name}
            </h2>
            <p className="text-xs text-[#696b79]">
              {product.fitNote} ·{' '}
              <span className="font-bold text-[#282c3f]">{formatINR(product.price)}</span>
            </p>
          </div>
        </div>

        {/* Inputs */}
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="space-y-2 rounded-2xl border border-[#eaeaec] p-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#282c3f]">Height</label>
              <span className="rounded-lg bg-[#f5f5f6] px-2.5 py-1 text-xs font-extrabold text-[#ff3f6c]">
                {heightCm} cm
              </span>
            </div>
            <input
              type="range"
              min={145}
              max={205}
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[#94969f]">
              <span>145 cm</span>
              <span>175 cm</span>
              <span>205 cm</span>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-[#eaeaec] p-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#282c3f]">Weight</label>
              <span className="rounded-lg bg-[#f5f5f6] px-2.5 py-1 text-xs font-extrabold text-[#ff3f6c]">
                {weightKg} kg
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={130}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[#94969f]">
              <span>40 kg</span>
              <span>75 kg</span>
              <span>130 kg</span>
            </div>
          </div>
        </div>

        {/* Preferred Fit */}
        <div className="mt-4">
          <p className="text-xs font-bold text-[#282c3f]">Preferred Fit</p>
          <div className="mt-2 grid grid-cols-3 gap-2.5">
            {FIT_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setPreferredFit(option.value)}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  preferredFit === option.value
                    ? 'border-[#ff3f6c] bg-[#ff3f6c]/5 ring-1 ring-[#ff3f6c]/20'
                    : 'border-[#eaeaec] bg-white hover:border-[#282c3f]/40'
                }`}
              >
                <p className="text-xs font-extrabold text-[#282c3f]">{option.value}</p>
                <p className="text-[10px] text-[#696b79]">{option.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Recommendation Output */}
        <div className="mt-5 rounded-2xl border border-[#282c3f]/10 bg-[#fafafa] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#282c3f] text-2xl font-extrabold text-white shadow-sm">
                {loading || !advice ? '…' : advice.recommendedSize}
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#696b79] uppercase">
                  Recommended Size
                </p>
                <p className="text-base font-extrabold text-[#282c3f]">
                  {loading || !advice ? 'Calculating fit...' : advice.fitSummary}
                </p>
                {advice?.alternativeSize && (
                  <p className="text-xs text-[#696b79]">
                    Close alternative:{' '}
                    <strong className="text-[#282c3f]">{advice.alternativeSize}</strong>
                  </p>
                )}
              </div>
            </div>

            {advice && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold ${badgeColor}`}
              >
                <ShieldCheck className="h-4 w-4" />
                {advice.confidencePct}% Fit Confidence
              </span>
            )}
          </div>

          {/* Confidence Meter */}
          <div className="mt-4">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#eaeaec]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${conf}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-[#94969f]">
              <span>Borderline (60%)</span>
              <span>Good (80%)</span>
              <span>Locked-In (95%+)</span>
            </div>
          </div>

          {/* Reasons */}
          {advice && (
            <ul className="mt-4 space-y-1.5">
              {advice.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-[#282c3f]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Community Feedback Callout */}
          {advice?.communityNote && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>Live Feedback Loop:</strong> {advice.communityNote}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={!advice}
            onClick={handleSaveOnly}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#282c3f]/20 bg-white px-4 py-3 text-xs font-bold text-[#282c3f] transition hover:border-[#282c3f]"
          >
            <Sparkles className="h-4 w-4 text-[#ff3f6c]" />
            Save Fit Profile
          </button>

          <button
            type="button"
            disabled={!advice || isRecommendedOutOfStock}
            onClick={handleAddToBag}
            className="inline-flex flex-[1.5] items-center justify-center gap-2 rounded-xl bg-[#ff3f6c] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#e62958] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingBag className="h-4 w-4" />
            {isRecommendedOutOfStock
              ? `Size ${advice?.recommendedSize} Out of Stock`
              : `Add Size ${advice?.recommendedSize ?? ''} to Bag (${conf}% Match)`}
          </button>
        </div>
      </div>
    </div>
  );
}