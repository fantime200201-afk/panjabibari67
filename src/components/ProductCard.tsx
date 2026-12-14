import type { Product, ProductBadge } from '../types/store';
import { formatTaka, sanitizeHexColor } from '../utils/storeLogic';

interface ProductCardProps {
  product: Product;
  badgeText?: ProductBadge;
  buttonVariant?: 'black' | 'orange';
  accentColor?: string;
  onSelect: (product: Product) => void;
}

export function ProductCard({
  product,
  badgeText,
  buttonVariant = 'black',
  accentColor = '#e85d04',
  onSelect,
}: ProductCardProps) {
  const badge = badgeText ?? product.badge;
  const safeAccent = sanitizeHexColor(accentColor, '#e85d04');

  return (
    <article className="bg-white border border-[#e2e2e2] rounded-[4px] p-3 flex flex-col justify-between relative hover:shadow-md transition-shadow">
      <span className="absolute top-3 left-3 z-10 bg-[#000000] text-white text-[10px] font-bold px-2.5 py-[3px] rounded-full uppercase tracking-wider leading-none">
        {badge}
      </span>

      <button
        type="button"
        onClick={() => onSelect(product)}
        aria-label={`View ${product.title}`}
        className="w-full h-[388px] flex items-center justify-center overflow-hidden rounded-[4px] cursor-pointer group bg-white"
      >
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          className="max-h-full w-full object-contain rounded-[4px] group-hover:scale-[1.02] transition-transform duration-200"
        />
      </button>

      <div className="pt-3 flex flex-col items-center text-center">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-[13.5px] font-normal text-[#111827] hover:text-[#e85d04] leading-[1.35] min-h-[38px] flex items-center justify-center px-1 cursor-pointer transition-colors"
        >
          {product.title}
        </button>

        {typeof product.rating === 'number' && (
          <div
            className="flex items-center justify-center gap-0.5 mt-1"
            aria-label={`Rated ${product.rating} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= product.rating!;
              return (
                <svg
                  key={star}
                  viewBox="0 0 20 20"
                  className={`w-3.5 h-3.5 ${
                    filled ? 'text-[#f97316] fill-[#f97316]' : 'text-[#f97316] fill-none'
                  }`}
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.51L10 14.42l-4.94 2.6.94-5.51-4-3.9 5.53-.8L10 1.8z" />
                </svg>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 mt-1.5 mb-3 text-[14px]">
          <span className="line-through text-[#6b7280] font-normal">
            {formatTaka(product.originalPrice)}
          </span>
          <span className="text-[#111827] font-bold">
            {formatTaka(product.price)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          style={buttonVariant === 'orange' ? { backgroundColor: safeAccent } : undefined}
          className={`w-full py-2.5 rounded-[4px] text-[12px] font-bold uppercase tracking-wide cursor-pointer transition-opacity ${
            buttonVariant === 'orange'
              ? 'text-white hover:opacity-90'
              : 'bg-[#000000] hover:bg-[#1f2937] text-white'
          }`}
        >
          SHOP NOW
        </button>
      </div>
    </article>
  );
}
