import { Check, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import type { PanjabiSize, Product } from '../types/store';
import { formatTaka } from '../utils/storeLogic';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: PanjabiSize, quantity: number) => void;
  onOrderNow: (product: Product, size: PanjabiSize, quantity: number) => void;
}

export function ProductModal({
  product,
  onClose,
  onAddToCart,
  onOrderNow,
}: ProductModalProps) {
  const [selectedSize, setSelectedSize] = useState<PanjabiSize>('L');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  if (!product) return null;

  const discountPct = Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100,
  );

  const handleAdd = () => {
    onAddToCart(product, selectedSize, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[6px] max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#e2e2e2] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 sm:p-6">
          {/* Product Image */}
          <div className="bg-[#f8f9fb] rounded-[4px] border border-[#e5e7eb] flex items-center justify-center p-3">
            <img
              src={product.image}
              alt={product.title}
              className="max-h-[420px] w-full object-contain rounded-[4px]"
            />
          </div>

          {/* Product Details */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-[#000000] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                  {product.badge}
                </span>
                <span className="text-[11px] font-semibold text-[#e85d04] bg-[#fff3eb] border border-[#f5b489] px-2 py-0.5 rounded-[4px]">
                  Save {discountPct}%
                </span>
                <span className="text-[11px] text-gray-500">Code: {product.code}</span>
              </div>

              <h2
                id="product-modal-title"
                className="text-[19px] font-bold text-[#111827] leading-snug mb-2"
              >
                {product.title}
              </h2>

              <div className="flex items-baseline gap-2.5 mb-3">
                <span className="text-[22px] font-bold text-[#e85d04]">
                  {formatTaka(product.price)}
                </span>
                <span className="text-[15px] line-through text-gray-400">
                  {formatTaka(product.originalPrice)}
                </span>
              </div>

              <p className="text-[13px] text-gray-600 leading-relaxed mb-4">
                {product.description}
              </p>

              <div className="text-[12.5px] space-y-1 text-gray-700 bg-[#f8f9fb] p-3 rounded-[4px] border border-gray-200 mb-4">
                <div>
                  <span className="font-semibold">Fabric:</span> {product.fabric}
                </div>
                <div>
                  <span className="font-semibold">Color:</span> {product.color}
                </div>
              </div>

              {/* Size Selector */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-[12.5px] mb-1.5">
                  <span className="font-semibold text-gray-900">Select Size</span>
                  <span className="text-gray-500">Chest: M(40) · L(42) · XL(44) · XXL(46)</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`py-2 rounded-[4px] text-[13px] font-semibold border cursor-pointer transition-colors ${
                        selectedSize === size
                          ? 'bg-[#000000] text-white border-[#000000]'
                          : 'bg-white text-gray-800 border-gray-300 hover:border-black'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity */}
              <div className="mb-5">
                <span className="block text-[12.5px] font-semibold text-gray-900 mb-1.5">
                  Quantity
                </span>
                <div className="inline-flex items-center border border-gray-300 rounded-[4px]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2 text-gray-700 hover:bg-gray-100 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-4 text-[13px] font-semibold" data-testid="modal-qty">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="p-2 text-gray-700 hover:bg-gray-100 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-200">
              <button
                type="button"
                onClick={handleAdd}
                className="py-2.5 px-4 rounded-[4px] bg-[#000000] hover:bg-[#1f2937] text-white text-[12.5px] font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>ADDED</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>ADD TO CART</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOrderNow(product, selectedSize, quantity)}
                className="py-2.5 px-4 rounded-[4px] bg-[#e85d04] hover:bg-[#d15203] text-white text-[12.5px] font-bold uppercase tracking-wide cursor-pointer transition-colors"
              >
                ORDER NOW
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
