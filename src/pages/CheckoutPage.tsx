import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Copy, CreditCard, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/UiStates';

const PAYMENT_METHODS = [
  { id: 'simulated_card', label: 'Simulated Debit / Credit Card', note: 'Instant mock authorization — no card number required' },
  { id: 'simulated_paypal', label: 'Simulated PayPal Express', note: 'One-click mock wallet approval' },
  { id: 'simulated_apple_pay', label: 'Simulated Apple Pay', note: 'Instant sandbox biometric approval' },
  { id: 'simulated_sepa', label: 'Simulated SEPA Instant', note: 'Mock European bank transfer' },
];

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { notify } = useToast();

  const [customerName, setCustomerName] = useState(user?.full_name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [billingCountry, setBillingCountry] = useState('European Union');
  const [paymentMethod, setPaymentMethod] = useState('simulated_card');
  const [simulateFailure, setSimulateFailure] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.full_name);
      setCustomerEmail((prev) => prev || user.email);
    }
  }, [user]);

  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'failed'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [failedOrderNumber, setFailedOrderNumber] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    order_id: number;
    order_number: string;
    total_amount: number;
    transaction_ref: string;
    keys: Array<{ product_title: string; platform_name: string; key_code: string; is_demo: boolean }>;
  } | null>(null);

  async function handleConfirmPurchase(e: React.FormEvent) {
    e.preventDefault();
    setStatus('processing');
    setErrorMessage(null);
    setFailedOrderNumber(null);

    // Brief realistic simulated authorization delay
    await new Promise((r) => window.setTimeout(r, 650));

    try {
      const res = await api.checkout({
        customer_name: customerName,
        customer_email: customerEmail,
        billing_country: billingCountry,
        payment_method: paymentMethod,
        simulate_failure: simulateFailure,
      });
      setConfirmation(res.data);
      setStatus('success');
      await refreshCart();
      notify(`Order ${res.data.order_number} confirmed! Simulated DEMO keys issued.`, 'success');
    } catch (err) {
      setStatus('failed');
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        const failData = err.data as { order_number?: string } | undefined;
        if (failData?.order_number) {
          setFailedOrderNumber(failData.order_number);
        }
      } else {
        setErrorMessage('Simulated payment failed. Please retry.');
      }
    }
  }

  function copyKey(code: string) {
    navigator.clipboard?.writeText(code);
    notify(`Copied ${code} to clipboard.`, 'info');
  }

  if (status === 'success' && confirmation) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="rounded-2xl bg-[#1b1536] border border-emerald-500/30 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3 text-emerald-400">
            <CheckCircle2 className="w-7 h-7 shrink-0" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Order Confirmed — Keys Delivered
            </h1>
          </div>
          <p className="text-sm text-[#cfc9e8]">
            Your simulated payment succeeded and your order has been saved to your account. All codes below are clearly marked simulated DEMO keys for educational demonstration.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-white/8 text-sm">
            <div>
              <div className="text-xs text-[#8f87b5]">Order Number</div>
              <div className="font-mono font-semibold text-white mt-0.5">{confirmation.order_number}</div>
            </div>
            <div>
              <div className="text-xs text-[#8f87b5]">Simulated Reference</div>
              <div className="font-mono font-semibold text-white mt-0.5">{confirmation.transaction_ref}</div>
            </div>
            <div>
              <div className="text-xs text-[#8f87b5]">Total Paid (Simulated)</div>
              <div className="font-mono font-semibold text-emerald-400 mt-0.5 tabular-nums">
                €{confirmation.total_amount.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Issued Simulated DEMO Keys */}
        <div className="rounded-2xl bg-[#1b1536] border border-white/8 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-white inline-flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#b89eff]" />
              <span>Your Simulated Digital Keys ({confirmation.keys.length})</span>
            </h2>
            <span className="text-xs text-amber-300 font-medium">Simulated DEMO Codes Only</span>
          </div>

          <div className="divide-y divide-white/8">
            {confirmation.keys.map((k) => (
              <div key={k.key_code} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-white text-sm">{k.product_title}</div>
                  <div className="text-xs text-[#9c95bc]">{k.platform_name} · Non-commercial simulated key</div>
                </div>
                <div className="flex items-center gap-2">
                  <code className="px-3 py-1.5 rounded-lg bg-[#120d26] border border-white/10 font-mono text-sm text-[#d9ccff] tracking-wider">
                    {k.key_code}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyKey(k.key_code)}
                    aria-label={`Copy key ${k.key_code}`}
                    className="h-9 px-3 rounded-lg bg-[#261e4d] hover:bg-[#312761] text-xs font-medium text-white inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/account"
            className="px-5 py-2.5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white transition-colors"
          >
            View in Account &amp; Order History
          </Link>
          <Link
            to="/store"
            className="px-5 py-2.5 rounded-lg bg-[#1b1536] border border-white/10 hover:border-[#7c4dff] text-sm font-medium text-white transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          title="No items ready for checkout"
          description="Add a game key or gift card offer from the store before starting simulated checkout."
          action={
            <Link
              to="/store"
              className="px-5 py-2.5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white"
            >
              Browse Store
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="pb-6 border-b border-white/8">
        <h1 className="font-display text-3xl font-bold text-white">Simulated Checkout</h1>
        <p className="text-sm text-[#9e97ba] mt-1">
          No real money is charged and no real credit card details are collected. Orders issue simulated DEMO keys.
        </p>
      </div>

      {status === 'failed' && errorMessage && (
        <div className="rounded-xl bg-[#2a1428] border border-rose-500/40 p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <div className="font-semibold text-white">Simulated Payment Declined</div>
            <p className="text-rose-200/90">{errorMessage}</p>
            {failedOrderNumber && (
              <p className="text-xs text-rose-200/70 font-mono">
                Recorded failed attempt: {failedOrderNumber} (visible in Order History)
              </p>
            )}
            <p className="text-xs text-[#cfc9e8] pt-1">
              Your cart items are preserved. Uncheck &ldquo;Simulate failed payment&rdquo; below to complete a successful purchase.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleConfirmPurchase} className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
        <div className="space-y-6">
          {/* Customer Delivery Details */}
          <section className="rounded-xl bg-[#1b1536] border border-white/8 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">1. Customer Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="checkout-name" className="block text-xs font-medium text-[#b2abd0]">
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white focus:outline-none focus:border-[#7c4dff]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="checkout-email" className="block text-xs font-medium text-[#b2abd0]">
                  Delivery Email
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white focus:outline-none focus:border-[#7c4dff]"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="checkout-country" className="block text-xs font-medium text-[#b2abd0]">
                  Billing Region / Country
                </label>
                <select
                  id="checkout-country"
                  value={billingCountry}
                  onChange={(e) => setBillingCountry(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white focus:outline-none focus:border-[#7c4dff]"
                >
                  <option value="European Union">European Union</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="United States">United States</option>
                  <option value="Canada">Canada</option>
                  <option value="Global">Other / Global</option>
                </select>
              </div>
            </div>
          </section>

          {/* Simulated Payment Method */}
          <section className="rounded-xl bg-[#1b1536] border border-white/8 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-white inline-flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#b89eff]" />
                <span>2. Simulated Payment Method</span>
              </h2>
              <span className="text-xs text-emerald-400">Sandbox Mode</span>
            </div>

            <div className="space-y-2.5">
              {PAYMENT_METHODS.map((m) => (
                <label
                  key={m.id}
                  className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                    paymentMethod === m.id
                      ? 'bg-[#261e4d] border-[#7c4dff]'
                      : 'bg-[#140f2c] border-white/8 hover:border-white/20'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={m.id}
                    checked={paymentMethod === m.id}
                    onChange={() => setPaymentMethod(m.id)}
                    className="mt-1 accent-[#7c4dff]"
                  />
                  <div>
                    <div className="text-sm font-medium text-white">{m.label}</div>
                    <div className="text-xs text-[#9c95bc]">{m.note}</div>
                  </div>
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-white/8">
              <label className="flex items-center gap-2.5 text-xs text-[#c7c1e0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                  className="w-4 h-4 accent-rose-500"
                />
                <span>Simulate failed payment response (for testing failed checkout handling)</span>
              </label>
            </div>
          </section>
        </div>

        {/* Sticky Order Summary */}
        <aside className="rounded-xl bg-[#1b1536] border border-white/8 p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold text-white">Order Summary</h2>

          <ul className="divide-y divide-white/8 text-sm">
            {cart.items.map((item) => (
              <li key={item.offer_id} className="py-3 flex justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-white truncate">
                    {item.title} × {item.quantity}
                  </div>
                  <div className="text-xs text-[#9c95bc] truncate">
                    {item.seller_name} · {item.platform_name}
                  </div>
                </div>
                <div className="font-mono text-white tabular-nums shrink-0">€{item.line_total.toFixed(2)}</div>
              </li>
            ))}
          </ul>

          <dl className="space-y-2.5 text-sm border-t border-white/8 pt-4">
            <div className="flex justify-between text-[#c7c1e0]">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular-nums text-white">€{cart.subtotal.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between text-[#c7c1e0]">
              <dt>Buyer Protection Fee</dt>
              <dd className="font-mono tabular-nums text-white">€{cart.service_fee.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold text-white pt-2 border-t border-white/8">
              <dt>Total Due (Simulated)</dt>
              <dd className="font-mono text-xl tabular-nums">€{cart.total.toFixed(2)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={status === 'processing'}
            className="w-full h-11 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] disabled:opacity-60 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
          >
            {status === 'processing' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing Simulated Payment...</span>
              </>
            ) : (
              <span>Confirm Simulated Purchase</span>
            )}
          </button>

          <div className="flex items-start gap-2 text-xs text-[#9c95bc]">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>Transactional checkout locks stock, verifies live seller prices, and issues DEMO keys.</span>
          </div>
        </aside>
      </form>
    </div>
  );
}
