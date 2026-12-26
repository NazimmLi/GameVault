import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  Search,
  Store,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import type {
  AdminOverview,
  Banner,
  CatalogFilters,
  HomepageSection,
  OrderDetail,
  OrderSummary,
  Product,
  ProductOffer,
  Seller,
  User,
} from '../types/marketplace';
import { Modal } from '../components/UiStates';

type AdminTab = 'products' | 'sellers' | 'orders' | 'users' | 'homepage';
type AdminOfferRow = ProductOffer & { product_title: string };
type AdminUserRow = User & { order_count: number; lifetime_spend: number };

export function AdminPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<AdminTab>('products');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [filters, setFilters] = useState<CatalogFilters | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [offers, setOffers] = useState<AdminOfferRow[]>([]);
  const [offerFilter, setOfferFilter] = useState('');
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [loading, setLoading] = useState(true);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [prodForm, setProdForm] = useState({
    title: '',
    description: '',
    image_url: 'art:frost-bastion',
    category_id: 1,
    platform_id: 1,
    region_id: 1,
    release_year: 2026,
    publisher: 'Independent Studio',
    drm_launcher: 'Steam Key',
    is_bestseller: false,
    is_special_deal: false,
    is_active: true,
  });

  // Seller create & edit modal state
  const [newSellerName, setNewSellerName] = useState('');
  const [newSellerResponse, setNewSellerResponse] = useState('Instant delivery');
  const [editingSeller, setEditingSeller] = useState<{
    id: number;
    name: string;
    rating: string;
    response_time: string;
    verified: boolean;
  } | null>(null);

  // Offer create & edit modal state
  const [offerForm, setOfferForm] = useState({
    product_id: 1,
    seller_id: 1,
    region_id: 1,
    price: '19.99',
    original_price: '49.99',
    stock_quantity: '25',
  });
  const [editingOffer, setEditingOffer] = useState<{
    id: number;
    product_title: string;
    seller_name: string;
    price: string;
    original_price: string;
    stock_quantity: string;
    is_available: boolean;
  } | null>(null);

  // Order & User detail modal state
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, fil, prods, sells, offs, ords, usrs, hp] = await Promise.all([
        api.adminOverview(),
        api.getFilters(),
        api.adminProducts(),
        api.adminSellers(),
        api.adminOffers(),
        api.adminOrders(),
        api.adminUsers(),
        api.adminHomepage(),
      ]);
      setOverview(ov.data);
      setFilters(fil.data);
      setProducts(prods.data);
      setSellers(sells.data);
      setOffers(offs.data);
      setOrders(ords.data);
      setUsers(usrs.data);
      setBanners(hp.data.banners);
      setSections(hp.data.sections);
      if (prods.data[0] && sells.data[0]) {
        setOfferForm((prev) => ({
          ...prev,
          product_id: prev.product_id || prods.data[0].id,
          seller_id: prev.seller_id || sells.data[0].id,
          region_id: prev.region_id || fil.data.regions[0]?.id || 1,
        }));
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openNewProduct() {
    setEditingProductId(null);
    setProdForm({
      title: '',
      description: '',
      image_url: '/src/assets/images/cover_chrono_odyssey_1798237976667.jpg',
      category_id: filters?.categories[0]?.id || 1,
      platform_id: filters?.platforms[0]?.id || 1,
      region_id: filters?.regions[0]?.id || 1,
      release_year: 2026,
      publisher: 'Independent Studio',
      drm_launcher: 'Steam Key',
      is_bestseller: false,
      is_special_deal: false,
      is_active: true,
    });
    setProductModalOpen(true);
  }

  function openEditProduct(p: Product) {
    setEditingProductId(p.id);
    setProdForm({
      title: p.title,
      description: p.description,
      image_url: p.image_url,
      category_id: p.category_id,
      platform_id: p.platform_id,
      region_id: p.region_id,
      release_year: p.release_year,
      publisher: p.publisher,
      drm_launcher: p.drm_launcher,
      is_bestseller: p.is_bestseller,
      is_special_deal: p.is_special_deal,
      is_active: p.is_active,
    });
    setProductModalOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify('Image must be 2 MB or smaller.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.adminUploadImage(String(reader.result));
        setProdForm((prev) => ({ ...prev, image_url: res.data.image_url }));
        notify('Cover image uploaded.', 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Image upload failed.', 'error');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingProductId) {
        await api.adminUpdateProduct(editingProductId, prodForm);
        notify('Product updated.', 'success');
      } else {
        await api.adminCreateProduct(prodForm);
        notify('Product created.', 'success');
      }
      setProductModalOpen(false);
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save product.', 'error');
    }
  }

  async function handleDeleteProduct(id: number, title: string) {
    try {
      await api.adminDeleteProduct(id);
      notify(`Deleted "${title}".`, 'info');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete product.', 'error');
    }
  }

  async function handleCreateSeller(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.adminCreateSeller({
        name: newSellerName,
        response_time: newSellerResponse,
        verified: true,
      });
      setNewSellerName('');
      notify('Seller created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create seller.', 'error');
    }
  }

  async function handleSaveSeller(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSeller) return;
    try {
      await api.adminUpdateSeller(editingSeller.id, {
        name: editingSeller.name,
        rating: Number(editingSeller.rating),
        response_time: editingSeller.response_time,
        verified: editingSeller.verified,
      });
      setEditingSeller(null);
      notify('Seller updated.', 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update seller.', 'error');
    }
  }

  async function handleCreateOffer(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.adminCreateOffer({
        product_id: Number(offerForm.product_id),
        seller_id: Number(offerForm.seller_id),
        region_id: Number(offerForm.region_id),
        price: Number(offerForm.price),
        original_price: Number(offerForm.original_price),
        stock_quantity: Number(offerForm.stock_quantity),
        is_available: true,
      });
      notify('Seller offer published.', 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create offer.', 'error');
    }
  }

  async function handleSaveOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOffer) return;
    try {
      const nextPrice = Math.max(0.01, Number(editingOffer.price));
      const nextOrig = Math.max(nextPrice, Number(editingOffer.original_price));
      await api.adminUpdateOffer(editingOffer.id, {
        price: nextPrice,
        original_price: nextOrig,
        stock_quantity: Math.max(0, Number(editingOffer.stock_quantity)),
        is_available: editingOffer.is_available,
      });
      setEditingOffer(null);
      notify(`Updated offer for ${editingOffer.product_title}.`, 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update offer.', 'error');
    }
  }

  async function handleToggleOfferAvailability(offer: AdminOfferRow) {
    try {
      await api.adminUpdateOffer(offer.id, {
        price: Number(offer.price),
        original_price: Math.max(Number(offer.price), Number(offer.original_price)),
        stock_quantity: Number(offer.stock_quantity),
        is_available: !offer.is_available,
      });
      notify(`Updated availability for ${offer.product_title}.`, 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update offer.', 'error');
    }
  }

  async function handleDeleteOffer(id: number) {
    try {
      await api.adminDeleteOffer(id);
      notify('Offer deleted.', 'info');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete offer.', 'error');
    }
  }

  async function openAdminOrderDetail(orderId: number) {
    try {
      const res = await api.getOrder(orderId);
      setSelectedOrder(res.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load order details.', 'error');
    }
  }

  async function handleSaveBanner(banner: Banner) {
    try {
      await api.adminUpdateBanner(banner.id, { ...banner, is_active: Boolean(banner.is_active) });
      notify('Hero banner updated on homepage.', 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update banner.', 'error');
    }
  }

  async function handleSaveSection(sec: HomepageSection) {
    try {
      await api.adminUpdateSection(sec.id, {
        ...sec,
        is_enabled: Boolean(sec.is_enabled),
        max_items: Math.max(1, Math.min(16, Number(sec.max_items) || 4)),
        display_order: Number(sec.display_order) || 1,
      });
      notify(`Updated "${sec.title}" section.`, 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update section.', 'error');
    }
  }

  const filteredOffers = offers.filter((off) => {
    const term = offerFilter.trim().toLowerCase();
    if (!term) return true;
    return (
      off.product_title.toLowerCase().includes(term) ||
      off.seller_name.toLowerCase().includes(term) ||
      (off.region_name || '').toLowerCase().includes(term)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/8">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-sm text-[#9e97ba] mt-1">
            Role-protected catalog, seller offers, orders, users, and dynamic homepage controls.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewProduct}
          className="h-10 px-4 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Products', value: overview.total_products },
            { label: 'Sellers', value: overview.total_sellers },
            { label: 'Active Offers', value: overview.total_offers },
            { label: 'Users', value: overview.total_users },
            { label: 'Orders', value: overview.total_orders },
            { label: 'Paid Revenue', value: `€${Number(overview.total_revenue).toFixed(2)}` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-[#1b1536] border border-white/8 p-4">
              <div className="text-xs text-[#9c95bc]">{stat.label}</div>
              <div className="font-mono text-xl font-bold text-white mt-1 tabular-nums">{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-white/8 pb-3 overflow-x-auto">
        {(
          [
            { id: 'products', label: 'Products', icon: Package },
            { id: 'sellers', label: 'Sellers & Offers', icon: Store },
            { id: 'orders', label: 'Orders', icon: Tag },
            { id: 'users', label: 'Users', icon: Users },
            { id: 'homepage', label: 'Homepage CMS', icon: LayoutDashboard },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-10 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                tab === item.id ? 'bg-[#7c4dff] text-white' : 'text-[#b9b3d4] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-64 rounded-xl bg-[#1b1536] border border-white/8 animate-pulse" />
      ) : tab === 'products' ? (
        <div className="rounded-xl bg-[#1b1536] border border-white/8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/8 text-xs text-[#9e97ba]">
              <tr>
                <th className="py-3.5 px-4 font-medium">Product</th>
                <th className="py-3.5 px-4 font-medium">Platform · Region</th>
                <th className="py-3.5 px-4 font-medium">Lowest Price</th>
                <th className="py-3.5 px-4 font-medium">Homepage Flags</th>
                <th className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-white">{p.title}</div>
                    <div className="text-xs text-[#9c95bc]">{p.category_name} · {p.drm_launcher}</div>
                  </td>
                  <td className="py-3.5 px-4 text-[#cfc9e8]">
                    {p.platform_name} · {p.region_name}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-white">
                    {p.offer_count > 0 ? `€${Number(p.lowest_price).toFixed(2)}` : 'No offers'}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#b9b3d4]">
                    {[
                      p.is_bestseller ? 'Best Seller' : null,
                      p.is_special_deal ? 'Special Deal' : null,
                      !p.is_active ? 'Hidden' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Standard'}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-3">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="text-xs font-medium text-[#cbb8ff] hover:text-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id, p.title)}
                      className="text-xs font-medium text-rose-400 hover:text-rose-300"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'sellers' ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Seller */}
            <form onSubmit={handleCreateSeller} className="rounded-xl bg-[#1b1536] border border-white/8 p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-white">Add Marketplace Seller</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newSellerName}
                  onChange={(e) => setNewSellerName(e.target.value)}
                  placeholder="Seller name (e.g. Borealis Keys)"
                  className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                />
                <input
                  type="text"
                  value={newSellerResponse}
                  onChange={(e) => setNewSellerResponse(e.target.value)}
                  placeholder="Delivery speed"
                  className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-xs font-semibold text-white"
              >
                Create Seller
              </button>
            </form>

            {/* Add Product Offer */}
            <form onSubmit={handleCreateOffer} className="rounded-xl bg-[#1b1536] border border-white/8 p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-white">Publish New Product Offer</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={offerForm.product_id}
                  onChange={(e) => setOfferForm((f) => ({ ...f, product_id: Number(e.target.value) }))}
                  className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <select
                  value={offerForm.seller_id}
                  onChange={(e) => setOfferForm((f) => ({ ...f, seller_id: Number(e.target.value) }))}
                  className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  value={offerForm.region_id}
                  onChange={(e) => setOfferForm((f) => ({ ...f, region_id: Number(e.target.value) }))}
                  className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                >
                  {filters?.regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  required
                  value={offerForm.stock_quantity}
                  onChange={(e) => setOfferForm((f) => ({ ...f, stock_quantity: e.target.value }))}
                  placeholder="Stock Qty"
                  aria-label="Offer stock quantity"
                  className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm font-mono text-white"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0.5"
                  required
                  value={offerForm.price}
                  onChange={(e) => setOfferForm((f) => ({ ...f, price: e.target.value }))}
                  placeholder="Price €"
                  aria-label="Offer price"
                  className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm font-mono text-white"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0.5"
                  required
                  value={offerForm.original_price}
                  onChange={(e) => setOfferForm((f) => ({ ...f, original_price: e.target.value }))}
                  placeholder="Original MSRP €"
                  aria-label="Offer original MSRP"
                  className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm font-mono text-white"
                />
              </div>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-xs font-semibold text-white"
              >
                Create Offer
              </button>
            </form>
          </div>

          {/* Registered Sellers Table */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-white">Marketplace Sellers ({sellers.length})</h2>
            <div className="rounded-xl bg-[#1b1536] border border-white/8 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/8 text-xs text-[#9e97ba]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Seller</th>
                    <th className="py-3 px-4 font-medium">Rating</th>
                    <th className="py-3 px-4 font-medium">Delivery Speed</th>
                    <th className="py-3 px-4 font-medium">Verification</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {sellers.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-medium text-white">{s.name}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#cfc9e8]">
                        {Number(s.rating).toFixed(2)} ★
                      </td>
                      <td className="py-3 px-4 text-[#cfc9e8]">{s.response_time}</td>
                      <td className="py-3 px-4 text-xs">
                        {s.verified ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                          </span>
                        ) : (
                          <span className="text-[#9c95bc]">Standard</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSeller({
                              id: s.id,
                              name: s.name,
                              rating: String(s.rating),
                              response_time: s.response_time,
                              verified: Boolean(s.verified),
                            })
                          }
                          className="text-xs font-medium text-[#cbb8ff] hover:text-white inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Existing Offers Table */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-white">
                Seller Offers ({filteredOffers.length})
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#8f87b5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={offerFilter}
                  onChange={(e) => setOfferFilter(e.target.value)}
                  placeholder="Filter by product or seller..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#1b1536] border border-white/12 text-xs text-white placeholder:text-[#7c759e]"
                />
              </div>
            </div>
            <div className="rounded-xl bg-[#1b1536] border border-white/8 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/8 text-xs text-[#9e97ba]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Product</th>
                    <th className="py-3 px-4 font-medium">Seller · Region</th>
                    <th className="py-3 px-4 font-medium">Price (€)</th>
                    <th className="py-3 px-4 font-medium">Stock</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {filteredOffers.map((off) => (
                    <tr key={off.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 text-white font-medium">{off.product_title}</td>
                      <td className="py-3 px-4 text-[#cfc9e8]">
                        {off.seller_name}
                        <span className="text-xs text-[#8f87b5]"> · {off.region_name}</span>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-white">
                        €{Number(off.price).toFixed(2)}
                        {Number(off.original_price) > Number(off.price) && (
                          <span className="ml-1.5 text-xs text-[#8f87b5] line-through">
                            €{Number(off.original_price).toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#cfc9e8]">{off.stock_quantity}</td>
                      <td className="py-3 px-4 text-xs">
                        <span className={off.is_available ? 'text-emerald-400' : 'text-rose-400'}>
                          {off.is_available ? 'Available' : 'Paused'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingOffer({
                              id: off.id,
                              product_title: off.product_title,
                              seller_name: off.seller_name,
                              price: String(off.price),
                              original_price: String(off.original_price),
                              stock_quantity: String(off.stock_quantity),
                              is_available: Boolean(off.is_available),
                            })
                          }
                          className="text-xs font-medium text-[#cbb8ff] hover:text-white"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleOfferAvailability(off)}
                          className="text-xs text-[#b9b3d4] hover:text-white"
                        >
                          {off.is_available ? 'Pause' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOffer(off.id)}
                          aria-label="Delete offer"
                          className="text-rose-400 hover:text-rose-300 inline-flex align-middle"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : tab === 'orders' ? (
        <div className="rounded-xl bg-[#1b1536] border border-white/8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/8 text-xs text-[#9e97ba]">
              <tr>
                <th className="py-3.5 px-4 font-medium">Order Number</th>
                <th className="py-3.5 px-4 font-medium">Customer</th>
                <th className="py-3.5 px-4 font-medium">Method</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Total</th>
                <th className="py-3.5 px-4 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#9c95bc]">
                    No orders placed yet.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono text-white">{o.order_number}</td>
                    <td className="py-3.5 px-4 text-[#cfc9e8]">
                      {o.customer_name || o.account_name}
                      <div className="text-xs text-[#8f87b5]">{o.customer_email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#b9b3d4]">{o.payment_method || 'simulated'}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      <span className={o.status === 'paid' ? 'text-emerald-400' : 'text-rose-400'}>{o.status}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-white text-right">
                      €{Number(o.total_amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openAdminOrderDetail(o.id)}
                        className="text-xs font-medium text-[#cbb8ff] hover:text-white inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'users' ? (
        <div className="rounded-xl bg-[#1b1536] border border-white/8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/8 text-xs text-[#9e97ba]">
              <tr>
                <th className="py-3.5 px-4 font-medium">Name</th>
                <th className="py-3.5 px-4 font-medium">Email</th>
                <th className="py-3.5 px-4 font-medium">Role</th>
                <th className="py-3.5 px-4 font-medium">Orders</th>
                <th className="py-3.5 px-4 font-medium text-right">Lifetime Spend</th>
                <th className="py-3.5 px-4 font-medium text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-4 text-white font-medium">{u.full_name}</td>
                  <td className="py-3.5 px-4 text-[#cfc9e8]">{u.email}</td>
                  <td className="py-3.5 px-4 text-xs font-medium text-[#cbb8ff]">{u.role}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-[#cfc9e8]">{u.order_count}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-white text-right">
                    €{Number(u.lifetime_spend).toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedUser(u)}
                      className="text-xs font-medium text-[#cbb8ff] hover:text-white"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Hero Banners Editor */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">Hero Promotional Banners</h2>
            {banners.map((b, idx) => (
              <div key={b.id} className="rounded-xl bg-[#1b1536] border border-white/8 p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-[#9c95bc]">Banner Headline</label>
                    <input
                      type="text"
                      value={b.title}
                      onChange={(e) => {
                        const next = [...banners];
                        next[idx] = { ...b, title: e.target.value };
                        setBanners(next);
                      }}
                      className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[#9c95bc]">Highlight Eyebrow</label>
                    <input
                      type="text"
                      value={b.highlight_text || ''}
                      onChange={(e) => {
                        const next = [...banners];
                        next[idx] = { ...b, highlight_text: e.target.value };
                        setBanners(next);
                      }}
                      className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[#9c95bc]">CTA Button Label</label>
                    <input
                      type="text"
                      value={b.cta_label}
                      onChange={(e) => {
                        const next = [...banners];
                        next[idx] = { ...b, cta_label: e.target.value };
                        setBanners(next);
                      }}
                      className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[#9c95bc]">CTA Destination Link</label>
                    <input
                      type="text"
                      value={b.cta_link}
                      onChange={(e) => {
                        const next = [...banners];
                        next[idx] = { ...b, cta_link: e.target.value };
                        setBanners(next);
                      }}
                      className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs text-[#9c95bc]">Subtitle</label>
                    <input
                      type="text"
                      value={b.subtitle}
                      onChange={(e) => {
                        const next = [...banners];
                        next[idx] = { ...b, subtitle: e.target.value };
                        setBanners(next);
                      }}
                      className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs text-[#9c95bc]">Banner Artwork URL</label>
                    <input
                      type="text"
                      value={b.image_url}
                      onChange={(e) => {
                        const next = [...banners];
                        next[idx] = { ...b, image_url: e.target.value };
                        setBanners(next);
                      }}
                      className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-xs text-white"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-[#cfc9e8]">
                    <input
                      type="checkbox"
                      checked={Boolean(b.is_active)}
                      onChange={(e) => {
                        const next = [...banners];
                        next[idx] = { ...b, is_active: e.target.checked };
                        setBanners(next);
                      }}
                      className="accent-[#7c4dff]"
                    />
                    <span>Active on Homepage</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleSaveBanner(b)}
                    className="h-9 px-4 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-xs font-semibold text-white"
                  >
                    Save Banner
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Homepage Sections Controls */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">Homepage Sections Order &amp; Visibility</h2>
            <div className="rounded-xl bg-[#1b1536] border border-white/8 divide-y divide-white/8">
              {sections.map((sec, idx) => (
                <div key={sec.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_90px_90px] gap-3 flex-1">
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => {
                        const next = [...sections];
                        next[idx] = { ...sec, title: e.target.value };
                        setSections(next);
                      }}
                      aria-label="Section title"
                      className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                    />
                    <input
                      type="text"
                      value={sec.subtitle || ''}
                      onChange={(e) => {
                        const next = [...sections];
                        next[idx] = { ...sec, subtitle: e.target.value };
                        setSections(next);
                      }}
                      aria-label="Section subtitle"
                      className="h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-sm text-white"
                    />
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={sec.display_order}
                      onChange={(e) => {
                        const next = [...sections];
                        next[idx] = { ...sec, display_order: Number(e.target.value) };
                        setSections(next);
                      }}
                      title="Display order"
                      aria-label="Display order"
                      className="h-9 px-2.5 rounded-lg bg-[#120d26] border border-white/12 text-xs font-mono text-white"
                    />
                    <input
                      type="number"
                      min="1"
                      max="16"
                      value={sec.max_items}
                      onChange={(e) => {
                        const next = [...sections];
                        next[idx] = { ...sec, max_items: Number(e.target.value) };
                        setSections(next);
                      }}
                      title="Max items"
                      aria-label="Max items"
                      className="h-9 px-2.5 rounded-lg bg-[#120d26] border border-white/12 text-xs font-mono text-white"
                    />
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <label className="flex items-center gap-2 text-xs text-[#cfc9e8]">
                      <input
                        type="checkbox"
                        checked={Boolean(sec.is_enabled)}
                        onChange={(e) => {
                          const next = [...sections];
                          next[idx] = { ...sec, is_enabled: e.target.checked };
                          setSections(next);
                        }}
                        className="accent-[#7c4dff]"
                      />
                      <span>Enabled</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSaveSection(sec)}
                      className="h-9 px-3.5 rounded-lg bg-[#261e4d] hover:bg-[#312761] text-xs font-medium text-white"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <Modal
        open={productModalOpen}
        title={editingProductId ? 'Edit Product' : 'Add New Product'}
        onClose={() => setProductModalOpen(false)}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4 text-sm">
          <div className="space-y-1">
            <label className="text-xs text-[#b2abd0]">Product Title</label>
            <input
              type="text"
              required
              minLength={2}
              value={prodForm.title}
              onChange={(e) => setProdForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full h-10 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#b2abd0]">Description</label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={prodForm.description}
              onChange={(e) => setProdForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full p-3 rounded-lg bg-[#120d26] border border-white/12 text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#b2abd0]">Category</label>
              <select
                value={prodForm.category_id}
                onChange={(e) => setProdForm((f) => ({ ...f, category_id: Number(e.target.value) }))}
                className="w-full h-9 px-2.5 rounded-lg bg-[#120d26] border border-white/12 text-white text-xs"
              >
                {filters?.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#b2abd0]">Platform</label>
              <select
                value={prodForm.platform_id}
                onChange={(e) => setProdForm((f) => ({ ...f, platform_id: Number(e.target.value) }))}
                className="w-full h-9 px-2.5 rounded-lg bg-[#120d26] border border-white/12 text-white text-xs"
              >
                {filters?.platforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#b2abd0]">Region</label>
              <select
                value={prodForm.region_id}
                onChange={(e) => setProdForm((f) => ({ ...f, region_id: Number(e.target.value) }))}
                className="w-full h-9 px-2.5 rounded-lg bg-[#120d26] border border-white/12 text-white text-xs"
              >
                {filters?.regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#b2abd0]">Publisher</label>
              <input
                type="text"
                value={prodForm.publisher}
                onChange={(e) => setProdForm((f) => ({ ...f, publisher: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#b2abd0]">DRM / Launcher</label>
              <input
                type="text"
                value={prodForm.drm_launcher}
                onChange={(e) => setProdForm((f) => ({ ...f, drm_launcher: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-[#b2abd0] block">Product Artwork URL or Upload</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={prodForm.image_url}
                onChange={(e) => setProdForm((f) => ({ ...f, image_url: e.target.value }))}
                className="flex-1 h-9 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white text-xs"
              />
              <label className="h-9 px-3 rounded-lg bg-[#261e4d] hover:bg-[#312761] text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs text-[#cfc9e8]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={prodForm.is_bestseller}
                onChange={(e) => setProdForm((f) => ({ ...f, is_bestseller: e.target.checked }))}
                className="accent-[#7c4dff]"
              />
              <span>Best Seller</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={prodForm.is_special_deal}
                onChange={(e) => setProdForm((f) => ({ ...f, is_special_deal: e.target.checked }))}
                className="accent-[#7c4dff]"
              />
              <span>Special Deal</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={prodForm.is_active}
                onChange={(e) => setProdForm((f) => ({ ...f, is_active: e.target.checked }))}
                className="accent-[#7c4dff]"
              />
              <span>Active</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-white/8">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="h-10 px-4 rounded-lg bg-white/8 text-sm text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white"
            >
              {editingProductId ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Seller Modal */}
      <Modal
        open={Boolean(editingSeller)}
        title="Edit Marketplace Seller"
        onClose={() => setEditingSeller(null)}
      >
        {editingSeller && (
          <form onSubmit={handleSaveSeller} className="space-y-4 text-sm">
            <div className="space-y-1">
              <label className="text-xs text-[#b2abd0]">Seller Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={editingSeller.name}
                onChange={(e) => setEditingSeller({ ...editingSeller, name: e.target.value })}
                className="w-full h-10 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#b2abd0]">Rating (1.0 - 5.0)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="5"
                  required
                  value={editingSeller.rating}
                  onChange={(e) => setEditingSeller({ ...editingSeller, rating: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#b2abd0]">Delivery Speed</label>
                <input
                  type="text"
                  value={editingSeller.response_time}
                  onChange={(e) => setEditingSeller({ ...editingSeller, response_time: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#cfc9e8]">
              <input
                type="checkbox"
                checked={editingSeller.verified}
                onChange={(e) => setEditingSeller({ ...editingSeller, verified: e.target.checked })}
                className="accent-[#7c4dff]"
              />
              <span>Verified Marketplace Seller</span>
            </label>
            <div className="flex justify-end gap-2 pt-3 border-t border-white/8">
              <button
                type="button"
                onClick={() => setEditingSeller(null)}
                className="h-10 px-4 rounded-lg bg-white/8 text-sm text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white"
              >
                Save Seller
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Offer Modal */}
      <Modal
        open={Boolean(editingOffer)}
        title="Edit Seller Offer"
        onClose={() => setEditingOffer(null)}
      >
        {editingOffer && (
          <form onSubmit={handleSaveOffer} className="space-y-4 text-sm">
            <div className="rounded-lg bg-[#120d26] border border-white/8 p-3 text-xs">
              <div className="font-semibold text-white">{editingOffer.product_title}</div>
              <div className="text-[#9c95bc] mt-0.5">Seller: {editingOffer.seller_name}</div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#b2abd0]">Price (€)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={editingOffer.price}
                  onChange={(e) => setEditingOffer({ ...editingOffer, price: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#b2abd0]">Original MSRP (€)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={editingOffer.original_price}
                  onChange={(e) => setEditingOffer({ ...editingOffer, original_price: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#b2abd0]">Stock Qty</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editingOffer.stock_quantity}
                  onChange={(e) => setEditingOffer({ ...editingOffer, stock_quantity: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#120d26] border border-white/12 text-white font-mono"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#cfc9e8]">
              <input
                type="checkbox"
                checked={editingOffer.is_available}
                onChange={(e) => setEditingOffer({ ...editingOffer, is_available: e.target.checked })}
                className="accent-[#7c4dff]"
              />
              <span>Offer Available for Purchase</span>
            </label>
            <div className="flex justify-end gap-2 pt-3 border-t border-white/8">
              <button
                type="button"
                onClick={() => setEditingOffer(null)}
                className="h-10 px-4 rounded-lg bg-white/8 text-sm text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white"
              >
                Save Offer
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Admin Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        title={selectedOrder ? `Order ${selectedOrder.order_number}` : 'Order Details'}
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#120d26] rounded-lg p-4 border border-white/8">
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
                <span className="text-[#8f87b5]">Email:</span>{' '}
                <span className="text-white">{selectedOrder.customer_email}</span>
              </div>
              <div>
                <span className="text-[#8f87b5]">Payment Method:</span>{' '}
                <span className="text-white">{selectedOrder.payment_method || 'simulated'}</span>
              </div>
              <div>
                <span className="text-[#8f87b5]">Total:</span>{' '}
                <span className="font-mono text-white">€{Number(selectedOrder.total_amount).toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-display font-semibold text-white">Line Items ({selectedOrder.items.length})</h3>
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
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#120d26] border border-white/8"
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

      {/* Admin User Details Modal */}
      <Modal
        open={Boolean(selectedUser)}
        title={selectedUser ? selectedUser.full_name : 'User Details'}
        onClose={() => setSelectedUser(null)}
      >
        {selectedUser && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#7c4dff] flex items-center justify-center font-display font-bold text-white">
                {selectedUser.avatar_initials || selectedUser.full_name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="font-semibold text-white">{selectedUser.full_name}</div>
                <div className="text-xs text-[#9c95bc]">{selectedUser.email}</div>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs bg-[#120d26] rounded-lg p-4 border border-white/8">
              <div>
                <dt className="text-[#8f87b5]">Role</dt>
                <dd className="text-[#cbb8ff] font-semibold uppercase mt-0.5">{selectedUser.role}</dd>
              </div>
              <div>
                <dt className="text-[#8f87b5]">User ID</dt>
                <dd className="font-mono text-white mt-0.5">#{selectedUser.id}</dd>
              </div>
              <div>
                <dt className="text-[#8f87b5]">Total Orders</dt>
                <dd className="font-mono text-white mt-0.5">{selectedUser.order_count}</dd>
              </div>
              <div>
                <dt className="text-[#8f87b5]">Lifetime Spend</dt>
                <dd className="font-mono text-white mt-0.5">€{Number(selectedUser.lifetime_spend).toFixed(2)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#8f87b5]">Joined</dt>
                <dd className="font-mono text-white mt-0.5">{selectedUser.created_at || '—'}</dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
