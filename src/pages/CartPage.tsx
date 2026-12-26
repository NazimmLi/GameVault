import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { GameCover } from '../components/GameCover';
import { EmptyState } from '../components/UiStates';

export function CartPage() {
  const { cart, loading, updateQuantity, removeItem } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  function handleProceed() {
    if (!isAuthenticated) {
      navigate('/login?redirect=/checkout');
      return;
    }
    navigate('/checkout');
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-6 border-b border-white/8">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Shopping Cart</h1>
          <p className="text-sm text-[#9e97ba] mt-1 tabular-nums">
            {cart.item_count} {cart.item_count === 1 ? 'item' : 'items'} selected
            {!isAuthenticated && cart.item_count > 0 ? ' · Saved locally until you sign in' : ''}
          </p>
        </div>
        <Link to="/store" className="text-sm font-medium text-[#b89eff] hover:text-white transition-colors">
          Continue Shopping
        </Link>
      </div>

      {loading ? (
        <div className="h-52 rounded-xl bg-[#1b1536] border border-white/8 animate-pulse" />
      ) : cart.items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Compare verified seller offers on PC, PlayStation, Xbox, and Nintendo Switch keys and add your favorites here."
          action={
            <Link
              to="/store"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white transition-colors"
            >
              <span>Browse Store</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
          {/* Cart Line Items */}
          <div className="rounded-xl bg-[#1b1536] border border-white/8 divide-y divide-white/8">
            {cart.items.map((item) => (
              <div key={`${item.offer_id}-${item.id}`} className="p-4 sm:p-5 flex gap-4">
                <Link
                  to={`/products/${item.product_id}`}
                  className="w-16 h-24 sm:w-20 sm:h-28 rounded-lg overflow-hidden shrink-0 bg-[#120d26]"
                >
                  <GameCover imageUrl={item.image_url} title={item.title} platformName={item.platform_name} />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                  <div>
                    <Link
                      to={`/products/${item.product_id}`}
                      className="font-display text-base font-semibold text-white hover:text-[#cbb8ff] transition-colors"
                    >
                      {item.title}
                    </Link>
                    <div className="text-xs text-[#9c95bc] mt-1">
                      {item.platform_name} · {item.region_name} · {item.drm_launcher}
                    </div>
                    <div className="text-xs text-[#cbb8ff] mt-1">
                      Seller: <span className="font-medium text-white">{item.seller_name}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-lg bg-[#120d26] border border-white/10">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.title}`}
                        onClick={() => updateQuantity(item.id, item.offer_id, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#c7c1e0] hover:text-white"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono text-sm font-medium text-white tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${item.title}`}
                        disabled={item.quantity >= Math.min(10, item.stock_quantity)}
                        onClick={() => updateQuantity(item.id, item.offer_id, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#c7c1e0] hover:text-white disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-mono text-base font-semibold text-white tabular-nums">
                          €{item.line_total.toFixed(2)}
                        </div>
                        <div className="font-mono text-[11px] text-[#8d86ad] tabular-nums">
                          €{item.unit_price.toFixed(2)} each
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id, item.offer_id)}
                        aria-label={`Remove ${item.title}`}
                        className="p-2 rounded-lg text-[#9e97ba] hover:text-rose-400 hover:bg-white/5 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary Sidebar */}
          <aside className="rounded-xl bg-[#1b1536] border border-white/8 p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-semibold text-white">Order Summary</h2>

            <dl className="space-y-3 text-sm border-b border-white/8 pb-4">
              <div className="flex justify-between text-[#c7c1e0]">
                <dt>Subtotal ({cart.item_count} {cart.item_count === 1 ? 'key' : 'keys'})</dt>
                <dd className="font-mono tabular-nums text-white">€{cart.subtotal.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between text-[#c7c1e0]">
                <dt>Buyer Protection Fee</dt>
                <dd className="font-mono tabular-nums text-white">€{cart.service_fee.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between text-base font-semibold text-white pt-2 border-t border-white/8">
                <dt>Estimated Total</dt>
                <dd className="font-mono text-lg tabular-nums">€{cart.total.toFixed(2)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={handleProceed}
              className="w-full h-11 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-2.5 text-xs text-[#9c95bc] leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Final totals are always verified server-side during checkout. Simulated payment only — no real card details collected.
              </span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
