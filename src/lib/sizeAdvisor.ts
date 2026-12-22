import type { FitFeedback, PreferredFit, Product, Size } from './types';

export interface SizeAdvice {
  recommendedSize: Size;
  alternativeSize: Size | null;
  confidencePct: number;
  fitSummary: string;
  reasons: string[];
  communityNote: string | null;
}

const SIZE_ORDER: Size[] = ['S', 'M', 'L', 'XL'];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function calculateSizeAdvice(
  heightCm: number,
  weightKg: number,
  preferredFit: PreferredFit,
  product?: Product,
  pastFeedbacks: FitFeedback[] = []
): SizeAdvice {
  const heightM = clamp(heightCm, 130, 220) / 100;
  const safeWeight = clamp(weightKg, 35, 160);
  const bmi = safeWeight / (heightM * heightM);

  // Continuous index: 0 = S, 1 = M, 2 = L, 3 = XL
  let index = 0;
  if (bmi < 20.5) index = 0.25;
  else if (bmi < 23.8) index = 1.0;
  else if (bmi < 27.5) index = 1.9;
  else index = 2.75;

  // Tall frame nudge
  if (heightCm >= 184) index += 0.45;
  else if (heightCm >= 176) index += 0.2;
  else if (heightCm <= 160) index -= 0.2;

  const reasons: string[] = [
    `Body frame index (BMI ${bmi.toFixed(1)}) at ${heightCm} cm / ${weightKg} kg`,
  ];

  // Preferred fit adjustment
  if (preferredFit === 'Slim') {
    index -= 0.28;
    reasons.push('Adjusted slightly snug for your Slim fit preference');
  } else if (preferredFit === 'Relaxed') {
    index += 0.42;
    reasons.push('Sized up slightly for your Relaxed fit preference');
  } else {
    reasons.push('Balanced for your Regular fit preference');
  }

  // Garment-specific fit bias
  if (product) {
    if (product.fitBias === 'slim') {
      index += 0.35;
      reasons.push(`${product.brand} item runs slightly slim — added comfort buffer`);
    } else if (product.fitBias === 'relaxed') {
      index -= 0.2;
      reasons.push(`Item already has a relaxed drape`);
    }
  }

  // Community feedback loop (real data from Fit Feedback!)
  let communityNote: string | null = null;
  let feedbackConfidenceDelta = 0;
  if (product && pastFeedbacks.length > 0) {
    const productFeedbacks = pastFeedbacks.filter((f) => f.productId === product.id);
    if (productFeedbacks.length > 0) {
      const tightCount = productFeedbacks.filter((f) => f.outcome === 'Too Tight').length;
      const looseCount = productFeedbacks.filter((f) => f.outcome === 'Too Loose').length;
      const perfectCount = productFeedbacks.filter((f) => f.outcome === 'Perfect Fit').length;

      if (tightCount > looseCount) {
        index += 0.25;
        feedbackConfidenceDelta -= 3;
        communityNote = `${tightCount} shopper(s) reported this item runs tight — nudged for safety.`;
      } else if (looseCount > tightCount) {
        index -= 0.2;
        feedbackConfidenceDelta -= 2;
        communityNote = `${looseCount} shopper(s) reported this item runs loose.`;
      } else if (perfectCount > 0) {
        feedbackConfidenceDelta += 4;
        communityNote = `${perfectCount} shopper(s) confirmed a True / Perfect Fit.`;
      }
    }
  }

  const clampedIndex = clamp(index, 0, 3);
  const roundedIdx = Math.round(clampedIndex);
  const recommendedSize = SIZE_ORDER[roundedIdx];

  // Distance from ideal center tells us how confident we are
  const boundaryDistance = Math.abs(clampedIndex - roundedIdx); // 0 (dead center) -> 0.5 (borderline)
  let confidencePct = Math.round(96 - boundaryDistance * 38 + feedbackConfidenceDelta);

  let alternativeSize: Size | null = null;
  if (boundaryDistance >= 0.28) {
    const altIdx = clampedIndex > roundedIdx ? roundedIdx + 1 : roundedIdx - 1;
    if (altIdx >= 0 && altIdx <= 3) {
      alternativeSize = SIZE_ORDER[altIdx];
    }
  }

  // Stock check warning
  if (product && product.stockBySize[recommendedSize] <= 0) {
    confidencePct -= 10;
    reasons.push(`Size ${recommendedSize} is currently out of stock`);
  }

  confidencePct = clamp(confidencePct, 62, 97);

  const fitSummary =
    confidencePct >= 88
      ? `High confidence match in ${recommendedSize}`
      : confidencePct >= 78
        ? `Strong match in ${recommendedSize}${alternativeSize ? ` (or ${alternativeSize})` : ''}`
        : `Borderline fit — compare ${recommendedSize} and ${alternativeSize ?? 'M'}`;

  return {
    recommendedSize,
    alternativeSize,
    confidencePct,
    fitSummary,
    reasons,
    communityNote,
  };
}