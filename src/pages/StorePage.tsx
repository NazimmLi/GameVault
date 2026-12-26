import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../services/api';
import type { CatalogFilters, PaginationMeta, Product } from '../types/marketplace';
import { ProductCard } from '../components/ProductCard';
import { EmptyState, ErrorState, LoadingGrid } from '../components/UiStates';

const SORT_OPTIONS = [
  { value: 'bestselling', label: 'Best Selling' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'newest', label: 'Newest Added' },
];

export function StorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<CatalogFilters | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    total_pages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const platform = searchParams.get('platform') || '';
  const region = searchParams.get('region') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const available = searchParams.get('available') === 'true';
  const sort = searchParams.get('sort') || 'bestselling';
  const q = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const [searchInput, setSearchInput] = useState(q);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    if (searchInput === q) return;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (searchInput.trim() === '') {
        next.delete('q');
      } else {
        next.set('q', searchInput.trim());
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchInput, q, searchParams, setSearchParams]);

  useEffect(() => {
    api
      .getFilters()
      .then((res) => setFilters(res.data))
      .catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getProducts({
        platform,
        region,
        category,
        min_price: minPrice,
        max_price: maxPrice,
        available: available ? 'true' : undefined,
        sort,
        q,
        page,
        limit: 12,
      });
      setProducts(res.data);
      if (res.meta?.pagination) {
        setPagination(res.meta.pagination);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load catalog.');
    } finally {
      setLoading(false);
    }
  }, [platform, region, category, minPrice, maxPrice, available, sort, q, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function updateParam(key: string, value: string | boolean) {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === false) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next);
  }

  function clearAllFilters() {
    setSearchParams({});
  }

  const hasActiveFilters = Boolean(platform || region || category || minPrice || maxPrice || available || q);

  const filterSidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-white">Filter Catalog</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-medium text-[#b89eff] hover:text-white transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Name Search inside Store */}
      <div className="space-y-2">
        <label htmlFor="store-filter-q" className="block text-xs font-medium text-[#b2abd0]">
          Title or Publisher
        </label>
        <input
          id="store-filter-q"
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Filter by name..."
          className="w-full h-9 px-3 rounded-lg bg-[#140f2c] border border-white/10 text-sm text-white placeholder:text-[#7c759e] focus:outline-none focus:border-[#7c4dff]"
        />
      </div>

      {/* Platform */}
      <div className="space-y-2 border-t border-white/8 pt-5">
        <div className="text-xs font-medium text-[#b2abd0]">Platform</div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParam('platform', '')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
              platform === '' ? 'bg-[#7c4dff] text-white font-medium' : 'text-[#cfc9e8] hover:bg-white/5'
            }`}
          >
            <span>All Platforms</span>
          </button>
          {filters?.platforms.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => updateParam('platform', p.slug || '')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                platform === p.slug ? 'bg-[#7c4dff] text-white font-medium' : 'text-[#cfc9e8] hover:bg-white/5'
              }`}
            >
              <span>{p.name}</span>
              <span className="text-xs opacity-70 tabular-nums">{p.product_count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div className="space-y-2 border-t border-white/8 pt-5">
        <label htmlFor="store-filter-cat" className="block text-xs font-medium text-[#b2abd0]">
          Category
        </label>
        <select
          id="store-filter-cat"
          value={category}
          onChange={(e) => updateParam('category', e.target.value)}
          className="w-full h-9 px-3 rounded-lg bg-[#140f2c] border border-white/10 text-sm text-white focus:outline-none focus:border-[#7c4dff]"
        >
          <option value="">All Categories</option>
          {filters?.categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name} ({c.product_count})
            </option>
          ))}
        </select>
      </div>

      {/* Region */}
      <div className="space-y-2 border-t border-white/8 pt-5">
        <label htmlFor="store-filter-region" className="block text-xs font-medium text-[#b2abd0]">
          Activation Region
        </label>
        <select
          id="store-filter-region"
          value={region}
          onChange={(e) => updateParam('region', e.target.value)}
          className="w-full h-9 px-3 rounded-lg bg-[#140f2c] border border-white/10 text-sm text-white focus:outline-none focus:border-[#7c4dff]"
        >
          <option value="">All Regions</option>
          {filters?.regions.map((r) => (
            <option key={r.id} value={r.code}>
              {r.name} ({r.product_count})
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div className="space-y-2 border-t border-white/8 pt-5">
        <div className="text-xs font-medium text-[#b2abd0]">Price Range (€)</div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            step="1"
            value={minPrice}
            onChange={(e) => updateParam('min_price', e.target.value)}
            placeholder="Min €"
            aria-label="Minimum price"
            className="h-9 px-3 rounded-lg bg-[#140f2c] border border-white/10 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-[#7c4dff]"
          />
          <input
            type="number"
            min="0"
            step="1"
            value={maxPrice}
            onChange={(e) => updateParam('max_price', e.target.value)}
            placeholder="Max €"
            aria-label="Maximum price"
            className="h-9 px-3 rounded-lg bg-[#140f2c] border border-white/10 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-[#7c4dff]"
          />
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-white/8 pt-5">
        <label className="flex items-center gap-2.5 text-sm text-[#d9d4f0] cursor-pointer">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => updateParam('available', e.target.checked)}
            className="w-4 h-4 rounded accent-[#7c4dff]"
          />
          <span>In stock offers only</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/8">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Store Catalog</h1>
          <p className="text-sm text-[#9e97ba] mt-1 tabular-nums">
            {loading ? 'Loading catalog...' : `${pagination.total} matching ${pagination.total === 1 ? 'product' : 'products'}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-10 px-4 rounded-lg bg-[#1b1536] border border-white/10 text-sm font-medium text-white inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="store-sort" className="text-xs text-[#9e97ba] hidden sm:inline">
              Sort by
            </label>
            <select
              id="store-sort"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="h-10 px-3 rounded-lg bg-[#1b1536] border border-white/10 text-sm text-white focus:outline-none focus:border-[#7c4dff]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block rounded-xl bg-[#1b1536] border border-white/8 p-5 sticky top-24">
          {filterSidebarContent}
        </aside>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/70" onClick={() => setMobileFiltersOpen(false)} />
            <div className="relative z-10 w-80 max-w-[85vw] h-full overflow-y-auto bg-[#1b1536] border-r border-white/10 p-6">
              <div className="flex justify-end mb-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="text-[#9e97ba] hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {filterSidebarContent}
              <div className="pt-6 mt-6 border-t border-white/8">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="w-full h-10 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white transition-colors"
                >
                  Show {pagination.total} {pagination.total === 1 ? 'Product' : 'Products'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div className="space-y-8">
          {error ? (
            <ErrorState message={error} onRetry={loadProducts} />
          ) : loading ? (
            <LoadingGrid count={8} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try widening your price range or clearing active platform and region filters."
              action={
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-5 py-2.5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white transition-colors"
                >
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.total_pages > 1 && (
                <nav
                  aria-label="Catalog pagination"
                  className="flex items-center justify-between pt-6 border-t border-white/8"
                >
                  <span className="text-xs text-[#9e97ba] tabular-nums">
                    Page {pagination.page} of {pagination.total_pages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => updateParam('page', String(pagination.page - 1))}
                      className="h-9 px-3 rounded-lg bg-[#1b1536] border border-white/10 text-sm text-white disabled:opacity-40 hover:border-[#7c4dff] inline-flex items-center gap-1 transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.total_pages}
                      onClick={() => updateParam('page', String(pagination.page + 1))}
                      className="h-9 px-3 rounded-lg bg-[#1b1536] border border-white/10 text-sm text-white disabled:opacity-40 hover:border-[#7c4dff] inline-flex items-center gap-1 transition-colors"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
