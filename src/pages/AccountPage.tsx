import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Copy, Eye, EyeOff, KeyRound, LogOut, Package, Settings, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { DigitalKey, OrderDetail, OrderSummary } from '../types/marketplace';
import { EmptyState, Modal } from '../components/UiStates';

export function AccountPage() {
  const { user, isAdmin, logout, updateUserLocal } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as 'keys' | 'orders' | 'settings') || 'keys';

  const [stats, setStats] = useState({ paid_orders: 0, total_spent: 0, total_keys: 0 });
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [keys, setKeys] = useState<DigitalKey[]>([]);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Settings form state
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const [profileRes, ordersRes, keysRes] = await Promise.all([
        api.getProfile(),
        api.getOrders(),
        api.getUserKeys(),
      ]);
      setStats(profileRes.data.stats);
      setFullName(profileRes.data.user.full_name);
      setOrders(ordersRes.data);
      setKeys(keysRes.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load account details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  async function openOrderDetail(orderId: number) {
    try {
      const res = await api.getOrder(orderId);
      setSelectedOrder(res.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load order details.', 'error');
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload: { full_name: string; current_password?: string; new_password?: string } = {
        full_name: fullName,
      };
      if (newPassword) {
        payload.current_password = currentPassword;
        payload.new_password = newPassword;
      }
      const res = await api.updateProfile(payload);
      updateUserLocal(res.data.user);
      setCurrentPassword('');
      setNewPassword('');
      notify('Account settings updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code);
    notify(`Copied ${code} to clipboard.`, 'info');
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Account Header & Summary Metrics */}
      <div className="rounded-2xl bg-[#1b1536] border border-white/8 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-[#7c4dff] flex items-center justify-center font-display text-xl font-bold text-white shrink-0">
            {user?.avatar_initials || user?.full_name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{user?.full_name}</h1>
            <p className="text-sm text-[#9e97ba]">
              {user?.email} · {user?.role === 'admin' ? 'Administrator' : 'Customer Account'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-xs text-[#8f87b5]">Paid Orders</div>
            <div className="font-mono text-xl font-bold text-white tabular-nums">{stats.paid_orders}</div>
          </div>
          <div>
            <div className="text-xs text-[#8f87b5]">Demo Keys</div>
            <div className="font-mono text-xl font-bold text-white tabular-nums">{stats.total_keys}</div>
          </div>
          <div>
            <div className="text-xs text-[#8f87b5]">Total Spent</div>
            <div className="font-mono text-xl font-bold text-white tabular-nums">€{Number(stats.total_spent).toFixed(2)}</div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                to="/admin"
                className="h-9 px-3.5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Panel</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3.5 rounded-lg bg-[#261e4d] hover:bg-[#312761] text-xs font-medium text-white inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-2 border-b border-white/8 pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'keys' })}
          className={`h-10 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'keys' ? 'bg-[#7c4dff] text-white' : 'text-[#b9b3d4] hover:bg-white/5 hover:text-white'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>My Digital Keys ({keys.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'orders' })}
          className={`h-10 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'orders' ? 'bg-[#7c4dff] text-white' : 'text-[#b9b3d4] hover:bg-white/5 hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Order History ({orders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'settings' })}
          className={`h-10 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'settings' ? 'bg-[#7c4dff] text-white' : 'text-[#b9b3d4] hover:bg-white/5 hover:text-white'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Account Settings</span>
        </button>
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="h-48 rounded-xl bg-[#1b1536] border border-white/8 animate-pulse" />
      ) : activeTab === 'keys' ? (
        keys.length === 0 ? (
          <EmptyState
            title="No digital keys yet"
            description="Complete a simulated checkout to generate and store DEMO digital activation keys in your library."
            action={
              <Link
                to="/store"
                className="px-5 py-2.5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white"
              >
                Explore Store
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-amber-300/90">
              All digital codes below are simulated DEMO activation keys generated for coursework demonstration.
            </p>
            <div className="rounded-xl bg-[#1b1536] border border-white/8 divide-y divide-white/8">
              {keys.map((item) => {
                const isRevealed = Boolean(revealedIds[item.id]);
                const masked = `${item.key_code.slice(0, 5)}••••-••••-${item.key_code.slice(-4)}`;
                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="font-display font-semibold text-white">{item.product_title}</div>
                      <div className="text-xs text-[#9c95bc]">
                        {item.platform_name} · {item.drm_launcher} · Seller: {item.seller_name} · Order{' '}
                        <span className="font-mono text-[#cbb8ff]">{item.order_number}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <code className="px-3 py-2 rounded-lg bg-[#120d26] border border-white/10 font-mono text-sm text-[#e0d4ff] tracking-wider">
                        {isRevealed ? item.key_code : masked}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        className="h-9 px-3 rounded-lg bg-[#261e4d] hover:bg-[#312761] text-xs font-medium text-white inline-flex items-center gap-1.5"
                      >
                        {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{isRevealed ? 'Hide' : 'Reveal'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyCode(item.key_code)}
                        className="h-9 px-3 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : activeTab === 'orders' ? (
        orders.length === 0 ? (
          <EmptyState
            title="No order history yet"
            description="Your completed and attempted simulated purchases will appear here with full itemized receipts."
          />
        ) : (
          <div className="rounded-xl bg-[#1b1536] border border-white/8 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/8 text-xs text-[#9e97ba]">
                <tr>
                  <th className="py-3.5 px-5 font-medium">Order Number</th>
                  <th className="py-3.5 px-5 font-medium">Date</th>
                  <th className="py-3.5 px-5 font-medium">Status</th>
                  <th className="py-3.5 px-5 font-medium">Keys</th>
                  <th className="py-3.5 px-5 font-medium text-right">Total</th>
                  <th className="py-3.5 px-5 font-medium text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-5 font-mono text-white font-medium">{order.order_number}</td>
                    <td className="py-3.5 px-5 text-[#b9b3d4] tabular-nums">{order.created_at.slice(0, 16)}</td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`text-xs font-semibold ${
                          order.status === 'paid'
                            ? 'text-emerald-400'
                            : order.status === 'failed'
                              ? 'text-rose-400'
                              : 'text-amber-300'
                        }`}
                      >
                        {order.status === 'paid'
                          ? 'Paid (Simulated)'
                          : order.status === 'failed'
                            ? 'Payment Failed'
                            : order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-[#cfc9e8]">{order.key_count ?? 0}</td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-white text-right">
                      €{Number(order.total_amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderDetail(order.id)}
                        className="text-xs font-medium text-[#cbb8ff] hover:text-white"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-lg rounded-xl bg-[#1b1536] border border-white/8 p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-semibold text-white">Profile &amp; Password</h2>
          <div className="space-y-1.5">
            <label htmlFor="acc-name" className="block text-xs font-medium text-[#b2abd0]">
              Full Name
            </label>
            <input
              id="acc-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#b2abd0]">Email Address</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26]/60 border border-white/8 text-sm text-[#8f87b5]"
            />
          </div>
          <div className="pt-3 border-t border-white/8 space-y-3">
            <div className="text-xs font-medium text-[#cbb8ff]">Change Password (Optional)</div>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
            />
            <input
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="w-full h-10 px-3.5 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="h-10 px-5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] disabled:opacity-60 text-sm font-semibold text-white"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        title={selectedOrder ? `Order ${selectedOrder.order_number}` : 'Order Details'}
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 text-xs bg-[#120d26] rounded-lg p-4 border border-white/8">
              <div>
                <span className="text-[#8f87b5]">Status:</span>{' '}
                <strong className="text-white uppercase">{selectedOrder.status}</strong>
              </div>
              <div>
                <span className="text-[#8f87b5]">Reference:</span>{' '}
                <span className="font-mono text-white">{selectedOrder.transaction_ref || '—'}</span>
              </div>
              <div>
                <span className="text-[#8f87b5]">Customer:</span>{' '}
                <span className="text-white">{selectedOrder.customer_name}</span>
              </div>
              <div>
                <span className="text-[#8f87b5]">Total:</span>{' '}
                <span className="font-mono text-white">€{Number(selectedOrder.total_amount).toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-display font-semibold text-white">Purchased Items</h3>
              {selectedOrder.items.length === 0 ? (
                <p className="text-xs text-[#9c95bc]">No items fulfilled (simulated payment declined).</p>
              ) : (
                <ul className="divide-y divide-white/8">
                  {selectedOrder.items.map((it) => (
                    <li key={it.id} className="py-2.5 flex justify-between gap-3">
                      <div>
                        <div className="font-medium text-white">
                          {it.product_title} × {it.quantity}
                        </div>
                        <div className="text-xs text-[#9c95bc]">
                          Seller: {it.seller_name} · {it.platform_name} · {it.region_name}
                        </div>
                      </div>
                      <div className="font-mono text-white tabular-nums">€{Number(it.line_total).toFixed(2)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selectedOrder.keys.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-display font-semibold text-white">Issued Simulated DEMO Keys</h3>
                <div className="space-y-2">
                  {selectedOrder.keys.map((k) => (
                    <div
                      key={k.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#120d26] border border-white/8"
                    >
                      <span className="text-xs text-[#cfc9e8] truncate">{k.product_title}</span>
                      <code className="font-mono text-xs text-[#d9ccff]">{k.key_code}</code>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
