import type {
  AdminOverview,
  ApiResponse,
  Banner,
  CartSummary,
  CatalogFilters,
  DigitalKey,
  HomepageSection,
  OrderDetail,
  OrderSummary,
  Product,
  ProductOffer,
  Seller,
  User,
} from '../types/marketplace';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

// Auth token kept strictly in JS memory (never localStorage/sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  data?: unknown;
  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = (await res.json().catch(() => ({
    success: false,
    error: 'Unexpected server response.',
  }))) as ApiResponse<T>;

  if (!res.ok || !payload.success) {
    throw new ApiError(payload.error || `Request failed (${res.status})`, res.status, payload.data);
  }

  return payload;
}

export const api = {
  // Homepage (distinct dynamic backend endpoints)
  getBanner: () => request<{ primary: Banner | null; banners: Banner[] }>('/api/homepage/banner'),
  getHomepageSections: () => request<HomepageSection[]>('/api/homepage/sections'),
  getBestsellers: () => request<Product[]>('/api/homepage/bestsellers'),
  getDeals: () => request<Product[]>('/api/homepage/deals'),
  getRecent: () => request<Product[]>('/api/homepage/recent'),

  // Catalog, Search & Details
  getFilters: () => request<CatalogFilters>('/api/products/filters'),
  getProducts: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== false) {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Product[]>(`/api/products${suffix}`);
  },
  searchProducts: (q: string, limit = 12) =>
    request<Product[]>(`/api/products/search?q=${encodeURIComponent(q)}&limit=${limit}`),
  getProduct: (id: number) => request<Product>(`/api/products/${id}`),
  getProductOffers: (id: number) => request<ProductOffer[]>(`/api/products/${id}/offers`),

  // Auth
  getAdminStatus: () => request<{ has_admin: boolean; can_claim_admin: boolean }>('/api/auth/admin-status'),
  claimAdmin: (body: { full_name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  register: (body: { full_name: string; email: string; password: string; confirm_password: string }) =>
    request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  logout: () => request<{ logged_out: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => request<{ user: User }>('/api/auth/me'),

  // Cart
  getCart: () => request<CartSummary>('/api/cart'),
  addToCart: (offer_id: number, quantity = 1) =>
    request<CartSummary>('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ offer_id, quantity }),
    }),
  updateCartItem: (id: number, quantity: number) =>
    request<CartSummary>(`/api/cart/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    }),
  removeCartItem: (id: number) => request<CartSummary>(`/api/cart/${id}`, { method: 'DELETE' }),
  mergeCart: (items: Array<{ offer_id: number; quantity: number }>) =>
    request<CartSummary>('/api/cart/merge', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  // Checkout & Orders
  checkout: (body: {
    customer_name: string;
    customer_email: string;
    billing_country: string;
    payment_method: string;
    simulate_failure?: boolean;
  }) =>
    request<{
      order_id: number;
      order_number: string;
      status: string;
      subtotal: number;
      service_fee: number;
      total_amount: number;
      transaction_ref: string;
      keys: Array<{ product_title: string; platform_name: string; key_code: string; is_demo: boolean }>;
    }>('/api/checkout', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getOrders: () => request<OrderSummary[]>('/api/orders'),
  getOrder: (id: number) => request<OrderDetail>(`/api/orders/${id}`),

  // User Profile & Keys
  getProfile: () =>
    request<{ user: User; stats: { paid_orders: number; total_spent: number; total_keys: number } }>(
      '/api/user/profile'
    ),
  updateProfile: (body: { full_name: string; current_password?: string; new_password?: string }) =>
    request<{ user: User }>('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  getUserKeys: () => request<DigitalKey[]>('/api/user/keys'),

  // Admin (RBAC Protected)
  adminOverview: () => request<AdminOverview>('/api/admin/overview'),
  adminProducts: () => request<Product[]>('/api/admin/products'),
  adminCreateProduct: (body: Record<string, unknown>) =>
    request<Product>('/api/admin/products', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateProduct: (id: number, body: Record<string, unknown>) =>
    request<Product>(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeleteProduct: (id: number) => request<{ deleted: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }),
  adminUploadImage: (image_base64: string) =>
    request<{ image_url: string }>('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ image_base64 }),
    }),
  adminSellers: () => request<Seller[]>('/api/admin/sellers'),
  adminCreateSeller: (body: Record<string, unknown>) =>
    request<{ id: number; name: string }>('/api/admin/sellers', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateSeller: (id: number, body: Record<string, unknown>) =>
    request<{ updated: boolean }>(`/api/admin/sellers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminOffers: () => request<Array<ProductOffer & { product_title: string }>>('/api/admin/offers'),
  adminCreateOffer: (body: Record<string, unknown>) =>
    request<{ id: number }>('/api/admin/offers', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateOffer: (id: number, body: Record<string, unknown>) =>
    request<{ updated: boolean }>(`/api/admin/offers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeleteOffer: (id: number) => request<{ deleted: boolean }>(`/api/admin/offers/${id}`, { method: 'DELETE' }),
  adminOrders: () => request<OrderSummary[]>('/api/admin/orders'),
  adminUsers: () =>
    request<Array<User & { order_count: number; lifetime_spend: number }>>('/api/admin/users'),
  adminHomepage: () => request<{ banners: Banner[]; sections: HomepageSection[] }>('/api/admin/homepage'),
  adminUpdateBanner: (id: number, body: Record<string, unknown>) =>
    request<{ updated: boolean }>(`/api/admin/banners/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminUpdateSection: (id: number, body: Record<string, unknown>) =>
    request<{ updated: boolean }>(`/api/admin/sections/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
};
