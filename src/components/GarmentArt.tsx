import type { Product } from '@/lib/types';

interface GarmentArtProps {
  product: Product;
  compact?: boolean;
}

function GarmentSvg({ product }: { product: Product }) {
  const { category, colorHex, accentHex, id } = product;

  if (category === 'Top') {
    const isBlazer = id === 'top-3';
    const isKurta = id === 'top-2';
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-sm">
        <path
          d={
            isKurta
              ? 'M38 18 L60 26 L82 18 L104 36 L94 56 L82 48 L82 104 L38 104 L38 48 L26 56 L16 36 Z'
              : 'M36 20 L60 30 L84 20 L106 38 L94 58 L80 50 L80 96 L40 96 L40 50 L26 58 L14 38 Z'
          }
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {isBlazer ? (
          <>
            <path d="M46 24 L60 66 L74 24" fill="none" stroke={accentHex} strokeWidth="2.6" />
            <circle cx="60" cy="70" r="2.2" fill={accentHex} />
            <circle cx="60" cy="80" r="2.2" fill={accentHex} />
          </>
        ) : (
          <>
            <path d="M60 26 L60 62" stroke={accentHex} strokeWidth="2" strokeLinecap="round" />
            <circle cx="60" cy="36" r="1.6" fill={accentHex} />
            <circle cx="60" cy="46" r="1.6" fill={accentHex} />
            <circle cx="60" cy="56" r="1.6" fill={accentHex} />
          </>
        )}
      </svg>
    );
  }

  if (category === 'Bottom') {
    const isPalazzo = id === 'bot-2';
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-sm">
        <path
          d={
            isPalazzo
              ? 'M32 18 L88 18 L96 102 L65 102 L60 54 L55 102 L24 102 Z'
              : 'M34 18 L86 18 L82 102 L64 102 L60 48 L56 102 L38 102 Z'
          }
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line x1="34" y1="28" x2="86" y2="28" stroke={accentHex} strokeWidth="2" />
        <line x1="60" y1="28" x2="60" y2="48" stroke={accentHex} strokeWidth="1.8" />
        <line x1="42" y1="28" x2="40" y2="40" stroke={accentHex} strokeWidth="1.5" opacity="0.65" />
        <line x1="78" y1="28" x2="80" y2="40" stroke={accentHex} strokeWidth="1.5" opacity="0.65" />
      </svg>
    );
  }

  if (category === 'Footwear') {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-sm">
        <path
          d="M18 74 Q22 46 42 48 L54 60 Q72 68 96 68 Q106 68 106 78 L104 86 L18 86 Z"
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M18 80 L105 80" stroke={accentHex} strokeWidth="2.6" strokeLinecap="round" />
        <line x1="48" y1="54" x2="58" y2="49" stroke={accentHex} strokeWidth="2" strokeLinecap="round" />
        <line x1="56" y1="60" x2="66" y2="55" stroke={accentHex} strokeWidth="2" strokeLinecap="round" />
        <line x1="65" y1="65" x2="74" y2="61" stroke={accentHex} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // Accessory (watch vs clutch)
  if (id === 'acc-1') {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-sm">
        <rect x="50" y="16" width="20" height="26" rx="4" fill={colorHex} stroke={accentHex} strokeWidth="2" />
        <rect x="50" y="78" width="20" height="26" rx="4" fill={colorHex} stroke={accentHex} strokeWidth="2" />
        <circle cx="60" cy="60" r="22" fill="#ffffff" stroke={accentHex} strokeWidth="3" />
        <circle cx="60" cy="60" r="17" fill={colorHex} opacity="0.35" />
        <line x1="60" y1="60" x2="60" y2="47" stroke={accentHex} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="60" y1="60" x2="70" y2="64" stroke={accentHex} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="60" cy="60" r="2.5" fill={accentHex} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-sm">
      <rect x="20" y="42" width="80" height="46" rx="8" fill={colorHex} stroke={accentHex} strokeWidth="2.2" />
      <path d="M22 46 L60 68 L98 46" fill="none" stroke={accentHex} strokeWidth="2.2" />
      <circle cx="60" cy="68" r="4.5" fill={accentHex} />
      <path d="M32 42 Q60 12 88 42" fill="none" stroke={accentHex} strokeWidth="1.8" strokeDasharray="3 3" />
    </svg>
  );
}

export function GarmentArt({ product, compact = false }: GarmentArtProps) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-black/5 ${
        compact ? 'h-20 w-20 p-2' : 'aspect-[4/4.2] w-full p-6'
      }`}
      style={{
        background: `radial-gradient(circle at 30% 20%, #ffffff 0%, ${product.colorHex}26 65%, ${product.accentHex}18 100%)`,
      }}
    >
      <GarmentSvg product={product} />
      {!compact && (
        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#282c3f] uppercase shadow-xs">
          {product.occasion}
        </span>
      )}
      {!compact && (
        <span
          className="absolute right-2.5 top-2.5 h-3.5 w-3.5 rounded-full border border-white shadow-xs"
          title={product.colorName}
          style={{ backgroundColor: product.colorHex }}
        />
      )}
    </div>
  );
}