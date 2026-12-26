import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, ShieldCheck, ShoppingCart, Star } from 'lucide-react';
import { api } from '../services/api';
import { useCart } from '../context/CartContext';
import type { Product, ProductOffer } from '../types/marketplace';
import { GameCover } from '../components/GameCover';
import { ErrorState } from '../components/UiStates';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addOffer } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [offers, setOffers] = useState<ProductOffer[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);

  const loadDetail = useCallback(async () => {
    const numericId = Number(id);
    if (!numericId) {
      setError('Invalid product identifier.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [prodRes, offersRes] = await Promise.all([
        api.getProduct(numericId),
        api.getProductOffers(numericId),
      ]);
      setProduct(prodRes.data);
      setOffers(offersRes.data);
      const firstAvail = offersRes.data.find((o) => o.is_available) || offersRes.data[0];
      setSelectedOfferId(firstAvail ? firstAvail.id : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load product.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const selectedOffer = offers.find((o) => o.id === selectedOfferId) || offers[0] || null;

  async function handleAdd(offer: ProductOffer, goToCart = false) {
    if (!product) return;
    setAddingId(offer.id);
    try {
      await addOffer(product, offer, 1);
      if (goToCart) {
        navigate('/cart');
      }
    } finally {
      setAddingId(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr_360px] gap-8 animate-pulse">
          <div className="aspect-[3/4] rounded-xl bg-[#1b1536]" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 bg-white/10 rounded" />
            <div className="h-4 w-1/2 bg-white/10 rounded" />
            <div className="h-32 w-full bg-white/10 rounded" />
          </div>
          <div className="h-80 rounded-xl bg-[#1b1536]" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <ErrorState message={error || 'Product not found.'} onRetry={loadDetail} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      <Link
        to="/store"
        className="inline-flex items-center gap-2 text-sm text-[#a59ec4] hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Store</span>
      </Link>

      {/* Main Product Showcase & Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr_360px] gap-8 items-start">
        {/* Left: Cover Art */}
        <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-white/10 bg-[#1b1536] max-w-[320px] w-full mx-auto lg:mx-0">
          <GameCover imageUrl={product.image_url} title={product.title} platformName={product.platform_name} />
        </div>

        {/* Center: Details & Specifications */}
        <div className="space-y-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#a59ec4]">
              <span className="font-medium text-[#cbb8ff]">{product.platform_name}</span>
              <span aria-hidden="true">·</span>
              <span>{product.region_name}</span>
              <span aria-hidden="true">·</span>
              <span>{product.category_name}</span>
              <span aria-hidden="true">·</span>
              <span>{product.drm_launcher}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
              {product.title}
            </h1>

            <div className="flex items-center gap-3 text-sm text-[#c4bee0]">
              <span className="inline-flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <strong className="text-white tabular-nums">{product.rating.toFixed(2)}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{product.sales_count.toLocaleString()} keys delivered</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{offers.length} seller offers</span>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#cfc9e8] leading-relaxed">{product.description}</p>

          {/* Product Specifications Grid */}
          <div className="border-t border-white/8 pt-6">
            <h2 className="font-display text-base font-semibold text-white mb-4">Product Specifications</h2>
            <dl className="grid grid-cols-2 gap-y-3 gap-x-6 text-sm">
              <div>
                <dt className="text-xs text-[#8f87b5]">Platform</dt>
                <dd className="text-white font-medium mt-0.5">{product.platform_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#8f87b5]">Activation Launcher</dt>
                <dd className="text-white font-medium mt-0.5">{product.drm_launcher}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#8f87b5]">Activation Region</dt>
                <dd className="text-white font-medium mt-0.5">{product.region_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#8f87b5]">Category</dt>
                <dd className="text-white font-medium mt-0.5">{product.category_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#8f87b5]">Publisher</dt>
                <dd className="text-white font-medium mt-0.5">{product.publisher}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#8f87b5]">Release Year</dt>
                <dd className="text-white font-medium mt-0.5 tabular-nums">{product.release_year}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <aside className="rounded-2xl bg-[#1b1536] border border-white/10 p-6 space-y-5 lg:sticky lg:top-24">
          {selectedOffer ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#9c95bc]">Selected Seller Offer</div>
                  <div className="font-display text-base font-semibold text-white mt-0.5">
                    {selectedOffer.seller_name}
                  </div>
                </div>
                <div className="text-right text-xs text-[#a59ec4]">
                  <span className="inline-flex items-center gap-1 text-white font-medium tabular-nums">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    {selectedOffer.seller_rating.toFixed(2)}
                  </span>
                  <div className="tabular-nums">{selectedOffer.seller_sales.toLocaleString()} sales</div>
                </div>
              </div>

              <div className="border-y border-white/8 py-4 space-y-1">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-3xl font-bold text-white tabular-nums">
                    €{selectedOffer.price.toFixed(2)}
                  </span>
                  {selectedOffer.discount_percent > 0 && (
                    <>
                      <span className="font-mono text-sm text-[#7f78a3] line-through tabular-nums">
                        €{selectedOffer.original_price.toFixed(2)}
                      </span>
                      <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                        Save {selectedOffer.discount_percent}%
                      </span>
                    </>
                  )}
                </div>
                <div className="text-xs text-[#9e97ba]">
                  Region: {selectedOffer.region_name} ·{' '}
                  {selectedOffer.is_available ? (
                    <span className="text-emerald-400">In Stock ({selectedOffer.stock_quantity} keys)</span>
                  ) : (
                    <span className="text-rose-400">Out of Stock</span>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!selectedOffer.is_available || addingId === selectedOffer.id}
                  onClick={() => handleAdd(selectedOffer, true)}
                  className="w-full h-11 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] disabled:opacity-50 text-sm font-semibold text-white transition-colors"
                >
                  Buy Now
                </button>
                <button
                  type="button"
                  disabled={!selectedOffer.is_available || addingId === selectedOffer.id}
                  onClick={() => handleAdd(selectedOffer, false)}
                  className="w-full h-11 rounded-lg bg-[#261e4d] hover:bg-[#312761] border border-white/10 disabled:opacity-50 text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{addingId === selectedOffer.id ? 'Adding...' : 'Add to Cart'}</span>
                </button>
              </div>

              <div className="space-y-2 pt-1 text-xs text-[#a59ec4]">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#b89eff] shrink-0" />
                  <span>{selectedOffer.response_time} · Simulated DEMO key issued on checkout</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Server-verified pricing &amp; instant order history access</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-[#a69fc6]">No active seller offers are available for this title.</div>
          )}
        </aside>
      </div>

      {/* Multi-Seller Offer Comparison Section */}
      <section aria-labelledby="compare-offers-heading" className="space-y-5 pt-4 border-t border-white/8">
        <div>
          <h2 id="compare-offers-heading" className="font-display text-2xl font-bold text-white">
            Compare Seller Offers ({offers.length})
          </h2>
          <p className="text-sm text-[#9e97ba] mt-1">
            All offers are fetched live from the marketplace database. Compare ratings, region, stock, and price to pick your preferred seller.
          </p>
        </div>

        <div className="rounded-xl bg-[#1b1536] border border-white/8 overflow-hidden divide-y divide-white/8">
          {offers.map((offer, idx) => {
            const isSelected = selectedOffer?.id === offer.id;
            return (
              <div
                key={offer.id}
                onClick={() => setSelectedOfferId(offer.id)}
                className={`p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer transition-colors ${
                  isSelected ? 'bg-[#251d4a]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#120d26] border border-white/10 flex items-center justify-center font-display font-bold text-sm text-[#cbb8ff] shrink-0">
                    {offer.seller_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-semibold text-white">{offer.seller_name}</span>
                      {offer.seller_verified && (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      )}
                      {idx === 0 && offer.is_available && (
                        <span className="text-xs font-medium text-[#cbb8ff]">· Lowest Price</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#9c95bc] mt-1">
                      <span className="inline-flex items-center gap-1 text-[#e5e2f5] tabular-nums">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        {offer.seller_rating.toFixed(2)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{offer.seller_sales.toLocaleString()} orders</span>
                      <span aria-hidden="true">·</span>
                      <span>{offer.region_name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{offer.response_time}</span>
                      <span aria-hidden="true">·</span>
                      <span className={offer.is_available ? 'text-emerald-400' : 'text-rose-400'}>
                        {offer.is_available ? `${offer.stock_quantity} in stock` : 'Sold out'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-5 shrink-0">
                  <div className="text-left md:text-right">
                    <div className="font-mono text-xl font-bold text-white tabular-nums">
                      €{offer.price.toFixed(2)}
                    </div>
                    {offer.discount_percent > 0 && (
                      <div className="font-mono text-xs text-[#8880ab] tabular-nums">
                        <span className="line-through mr-1.5">€{offer.original_price.toFixed(2)}</span>
                        <span className="text-emerald-400">-{offer.discount_percent}%</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!offer.is_available || addingId === offer.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAdd(offer, false);
                    }}
                    className="h-10 px-4 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] disabled:opacity-40 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    {addingId === offer.id ? 'Adding...' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
