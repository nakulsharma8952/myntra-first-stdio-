import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Heart, Sparkles } from 'lucide-react';
import { readDb } from '@/lib/db';
import type { Product } from '@/lib/types';
import { formatINR, getOutfitMatchScore } from '@/lib/utils';
import { GarmentArt } from '@/components/GarmentArt';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function SharedOutfitPage({ params }: PageProps) {
  const { id } = await params;
  const db = await readDb();
  const outfit = db.outfits.find((item) => item.id === id);

  if (!outfit) {
    notFound();
  }

  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const items = [outfit.topId, outfit.bottomId, outfit.footwearId, outfit.accessoryId]
    .map((pid) => (pid ? productMap.get(pid) : undefined))
    .filter((p): p is Product => Boolean(p));

  const harmony = getOutfitMatchScore(items);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 rounded-full border border-[#eaeaec] bg-white px-4 py-2 text-xs font-bold text-[#282c3f] transition hover:border-[#ff3f6c] hover:text-[#ff3f6c]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Myntra Fit Studio
      </Link>

      <div className="mt-6 rounded-3xl border border-[#eaeaec] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f0f0f2] pb-6">
          <div>
            <span className="rounded-full bg-[#ff3f6c]/10 px-3 py-1 text-[11px] font-bold tracking-wide text-[#ff3f6c] uppercase">
              Shared {outfit.occasion} Look
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#282c3f] sm:text-3xl">
              {outfit.name}
            </h1>
            <p className="mt-1 text-sm text-[#696b79]">
              Curated by <strong className="text-[#282c3f]">{outfit.createdBy}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#ff3f6c]/25 bg-[#ff3f6c]/5 px-3.5 py-2 text-xs font-extrabold text-[#ff3f6c]">
              <Sparkles className="h-3.5 w-3.5" />
              {harmony.score}% Match · {harmony.label}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#eaeaec] px-3.5 py-2 text-xs font-bold text-[#282c3f]">
              <Heart className="h-3.5 w-3.5 fill-[#ff3f6c] text-[#ff3f6c]" />
              {outfit.savesCount} saves
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((product) => (
            <article
              key={product.id}
              className="rounded-2xl border border-[#eaeaec] bg-[#fafafa] p-3"
            >
              <GarmentArt product={product} />
              <div className="mt-3">
                <p className="text-[10px] font-extrabold text-[#ff3f6c] uppercase">
                  {product.category} · {product.brand}
                </p>
                <h2 className="mt-1 text-sm font-bold text-[#282c3f]">{product.name}</h2>
                <p className="mt-1 text-xs text-[#696b79]">{product.fitNote}</p>
                <p className="mt-2 text-base font-extrabold text-[#282c3f]">
                  {formatINR(product.price)}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#282c3f] p-5 text-white">
          <div>
            <p className="text-xs font-medium text-white/70">Complete Look Price</p>
            <p className="text-2xl font-extrabold">{formatINR(outfit.totalPrice)}</p>
          </div>
          <Link
            href="/"
            className="rounded-xl bg-[#ff3f6c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#e62958]"
          >
            Build & Customize This Look
          </Link>
        </div>
      </div>
    </main>
  );
}