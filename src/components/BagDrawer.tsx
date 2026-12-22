'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  MessageSquare,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { FitIssue, Order, PreferredFit, Product, Size } from '@/lib/types';
import { formatINR } from '@/lib/utils';
import { GarmentArt } from './GarmentArt';

export interface HydratedCartItem {
  id: string;
  productId: string;
  size: Size;
  quantity: number;
  confidencePct?: number;
  product: Product;
  lineTotal: number;
}

interface BagDrawerProps {
  open: boolean;
  items: HydratedCartItem[];
  subtotal: number;
  totalMrp: number;
  savings: number;
  defaultHeightCm: number;
  defaultWeightKg: number;
  defaultFit: PreferredFit;
  onClose: () => void;
  onUpdateQty: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  onOrderPlaced: (order: Order) => void;
  onFeedbackSubmitted: () => void;
  onToast: (message: string) => void;
}

const FIT_ISSUES: FitIssue[] = [
  'Perfect Fit',
  'Too Tight',
  'Too Loose',
  'Length Issue',
  'Color Mismatch',
];

export function BagDrawer({
  open,
  items,
  subtotal,
  totalMrp,
  savings,
  defaultHeightCm,
  defaultWeightKg,
  defaultFit,
  onClose,
  onUpdateQty,
  onRemove,
  onOrderPlaced,
  onFeedbackSubmitted,
  onToast,
}: BagDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Post-order feedback state
  const [fbProductId, setFbProductId] = useState('');
  const [fbOutcome, setFbOutcome] = useState<FitIssue>('Perfect Fit');
  const [fbWantsReturn, setFbWantsReturn] = useState(false);
  const [fbComment, setFbComment] = useState('');
  const [submittingFb, setSubmittingFb] = useState(false);
  const [fbDone, setFbDone] = useState(false);

  if (!open) return null;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (customerName.trim().length < 2 || address.trim().length < 5) {
      onToast('Please enter your name and delivery address.');
      return;
    }

    try {
      setPlacingOrder(true);
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          address: address.trim(),
        }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        onToast(data.error ?? 'Could not place order.');
        return;
      }

      setConfirmedOrder(data.order);
      setFbProductId(data.order.items[0]?.productId ?? '');
      setFbDone(false);
      setFbComment('');
      setFbOutcome('Perfect Fit');
      setFbWantsReturn(false);
      onOrderPlaced(data.order);
      onToast(`Order ${data.order.id} placed!`);
    } finally {
      setPlacingOrder(false);
    }
  }

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmedOrder) return;
    const item =
      confirmedOrder.items.find((i) => i.productId === fbProductId) ??
      confirmedOrder.items[0];
    if (!item) return;

    try {
      setSubmittingFb(true);
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: confirmedOrder.id,
          productId: item.productId,
          sizeOrdered: item.size,
          heightCm: defaultHeightCm,
          weightKg: defaultWeightKg,
          preferredFit: defaultFit,
          outcome: fbOutcome,
          wantsReturn: fbWantsReturn,
          comment: fbComment.trim(),
        }),
      });
      if (!res.ok) {
        onToast('Could not submit feedback.');
        return;
      }
      setFbDone(true);
      onFeedbackSubmitted();
      onToast('Fit feedback saved to Store Insights!');
    } finally {
      setSubmittingFb(false);
    }
  }

  function handleClose() {
    setConfirmedOrder(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      onClick={handleClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#eaeaec] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#ff3f6c]" />
            <h2 className="text-base font-extrabold text-[#282c3f]">
              {confirmedOrder ? 'Order Confirmed' : `Your Bag (${items.length})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full p-1.5 text-[#696b79] transition hover:bg-[#f5f5f6] hover:text-[#282c3f]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {confirmedOrder ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <h3 className="mt-2 text-lg font-extrabold text-[#282c3f]">
                  Thank you, {confirmedOrder.customerName}!
                </h3>
                <p className="mt-1 text-xs text-[#696b79]">
                  Mock Order <strong className="text-[#282c3f]">{confirmedOrder.id}</strong> ·{' '}
                  {formatINR(confirmedOrder.totalAmount)}
                </p>
              </div>

              {/* Post-Order Fit Feedback Loop */}
              <div className="rounded-2xl border border-[#eaeaec] bg-[#fafafa] p-4">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#ff3f6c] uppercase">
                  <MessageSquare className="h-4 w-4" />
                  Post-Order Fit Feedback Loop
                </div>
                <p className="mt-1 text-xs text-[#696b79]">
                  Help future shoppers by sharing how this item fit — feeds straight into Store
                  Insights &amp; Size Advisor!
                </p>

                {fbDone ? (
                  <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-700">
                    Feedback recorded! Open Store Insights to see the live update.
                  </div>
                ) : (
                  <form onSubmit={handleSubmitFeedback} className="mt-3 space-y-3">
                    <select
                      value={fbProductId}
                      onChange={(e) => setFbProductId(e.target.value)}
                      className="w-full rounded-xl border border-[#eaeaec] bg-white px-3 py-2 text-xs font-semibold text-[#282c3f] outline-none focus:border-[#ff3f6c]"
                    >
                      {confirmedOrder.items.map((item) => (
                        <option key={`${item.productId}-${item.size}`} value={item.productId}>
                          {item.name} (Size {item.size})
                        </option>
                      ))}
                    </select>

                    <div className="flex flex-wrap gap-1.5">
                      {FIT_ISSUES.map((issue) => (
                        <button
                          key={issue}
                          type="button"
                          onClick={() => {
                            setFbOutcome(issue);
                            setFbWantsReturn(issue !== 'Perfect Fit');
                          }}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                            fbOutcome === issue
                              ? 'border-[#ff3f6c] bg-[#ff3f6c] text-white'
                              : 'border-[#eaeaec] bg-white text-[#282c3f]'
                          }`}
                        >
                          {issue}
                        </button>
                      ))}
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#282c3f]">
                      <input
                        type="checkbox"
                        checked={fbWantsReturn}
                        onChange={(e) => setFbWantsReturn(e.target.checked)}
                        className="h-4 w-4 accent-[#ff3f6c]"
                      />
                      Request size exchange / return
                    </label>

                    <textarea
                      rows={2}
                      value={fbComment}
                      onChange={(e) => setFbComment(e.target.value)}
                      placeholder="Quick note (e.g. slightly snug at shoulders)..."
                      className="w-full rounded-xl border border-[#eaeaec] bg-white px-3 py-2 text-xs text-[#282c3f] outline-none focus:border-[#ff3f6c]"
                    />

                    <button
                      type="submit"
                      disabled={submittingFb}
                      className="w-full rounded-xl bg-[#282c3f] py-2.5 text-xs font-bold text-white transition hover:bg-black disabled:opacity-50"
                    >
                      {submittingFb ? 'Submitting...' : 'Submit Fit Feedback'}
                    </button>
                  </form>
                )}
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full rounded-xl border border-[#eaeaec] py-2.5 text-xs font-bold text-[#282c3f] hover:border-[#282c3f]"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f5f5f6]">
                <ShoppingBag className="h-7 w-7 text-[#94969f]" />
              </div>
              <p className="mt-4 text-sm font-extrabold text-[#282c3f]">Your bag is empty</p>
              <p className="mt-1 max-w-xs text-xs text-[#696b79]">
                Add pieces from the catalog or send a complete Outfit Builder look straight here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 rounded-2xl border border-[#eaeaec] p-3"
                >
                  <GarmentArt product={item.product} compact />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-extrabold text-[#696b79] uppercase">
                          {item.product.brand}
                        </p>
                        <p className="truncate text-xs font-bold text-[#282c3f]">
                          {item.product.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        className="rounded-md p-1 text-[#94969f] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-[#f5f5f6] px-2 py-0.5 text-[10px] font-bold text-[#282c3f]">
                        Size: {item.size}
                      </span>
                      {item.confidencePct !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <ShieldCheck className="h-3 w-3" />
                          {item.confidencePct}% Fit
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center gap-1 rounded-lg border border-[#eaeaec]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                          className="p-1 text-[#282c3f] hover:bg-[#f5f5f6]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[20px] text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                          className="p-1 text-[#282c3f] hover:bg-[#f5f5f6]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-extrabold text-[#282c3f]">
                        {formatINR(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Mock Checkout Form */}
              <form
                id="checkout-form"
                onSubmit={handleCheckout}
                className="space-y-3 rounded-2xl border border-[#eaeaec] bg-[#fafafa] p-4"
              >
                <p className="text-xs font-extrabold text-[#282c3f] uppercase">
                  Mock Checkout Details
                </p>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name (e.g. Nakul Sharma)"
                  className="w-full rounded-xl border border-[#eaeaec] bg-white px-3 py-2 text-xs text-[#282c3f] outline-none focus:border-[#ff3f6c]"
                />
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Delivery address (e.g. Sector 18, Noida)"
                  className="w-full rounded-xl border border-[#eaeaec] bg-white px-3 py-2 text-xs text-[#282c3f] outline-none focus:border-[#ff3f6c]"
                />
              </form>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        {!confirmedOrder && items.length > 0 && (
          <div className="border-t border-[#eaeaec] bg-white p-5">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#696b79]">
                <span>Total MRP</span>
                <span>{formatINR(totalMrp)}</span>
              </div>
              <div className="flex justify-between font-semibold text-emerald-600">
                <span>Discount</span>
                <span>-{formatINR(savings)}</span>
              </div>
              <div className="flex justify-between border-t border-[#f0f0f2] pt-2 text-base font-extrabold text-[#282c3f]">
                <span>Total Amount</span>
                <span>{formatINR(subtotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled={placingOrder}
              className="mt-4 w-full rounded-xl bg-[#ff3f6c] py-3 text-sm font-extrabold text-white transition hover:bg-[#e62958] disabled:opacity-50"
            >
              {placingOrder ? 'Placing Mock Order...' : `Place Order · ${formatINR(subtotal)}`}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}