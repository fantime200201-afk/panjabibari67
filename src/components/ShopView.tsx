import { ArrowLeft, Search } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../types/store';
import { filterProducts } from '../utils/storeLogic';
import { ProductCard } from './ProductCard';
import { SectionHeaderBar } from './SectionHeaderBar';

interface ShopViewProps {
  products: Product[];
  initialCategory: 'all' | 'eid' | 'best-selling';
  onBackHome: () => void;
  onSelectProduct: (product: Product) => void;
}

export function ShopView({
  products,
  initialCategory,
  onBackHome,
  onSelectProduct,
}: ShopViewProps) {
  const [category, setCategory] = useState<'all' | 'eid' | 'best-selling'>(
    initialCategory,
  );
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'featured' | 'price-asc' | 'price-desc'>(
    'featured',
  );

  const visibleProducts = filterProducts(products, {
    category,
    query,
    sort,
  });

  const headingTitle =
    category === 'eid'
      ? 'Eid Panjabi Collection'
      : category === 'best-selling'
        ? 'Best Selling Panjabi'
        : 'All Panjabi Collection';

  return (
    <section className="max-w-[1250px] mx-auto px-4 xl:px-0 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gray-800 hover:text-[#e85d04] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Pills */}
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'eid', label: 'Eid Collection' },
                { id: 'best-selling', label: 'Best Selling' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3.5 py-1.5 rounded-[4px] text-[12px] font-semibold cursor-pointer transition-colors ${
                  category === tab.id
                    ? 'bg-[#e85d04] text-white'
                    : 'bg-white border border-[#e2e2e2] text-gray-700 hover:border-black'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search panjabi by name or code"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code or color..."
              className="bg-white border border-[#e2e2e2] rounded-[4px] pl-8 pr-3 py-1.5 text-[12.5px] focus:outline-none focus:border-black w-48"
            />
          </div>

          {/* Sort */}
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as 'featured' | 'price-asc' | 'price-desc')
            }
            className="bg-white border border-[#e2e2e2] rounded-[4px] px-3 py-1.5 text-[12.5px] focus:outline-none focus:border-black"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <SectionHeaderBar title={headingTitle} />

      {visibleProducts.length === 0 ? (
        <div className="bg-white border border-[#e2e2e2] rounded-[4px] p-12 text-center text-gray-500">
          No panjabi matched &ldquo;{query}&rdquo;. Try clearing your search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              badgeText={category === 'best-selling' ? 'MEN' : product.badge}
              buttonVariant={category === 'best-selling' ? 'orange' : 'black'}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </section>
  );
}
