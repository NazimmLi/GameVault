export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
  meta?: {
    pagination?: PaginationMeta;
    query?: string;
    count?: number;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: 'customer' | 'admin';
  avatar_initials?: string;
  created_at?: string;
}

export interface Product {
  id: number;
  title: string;
  slug: string;
  description: string;
  image_url: string;
  release_year: number;
  publisher: string;
  drm_launcher: string;
  rating: number;
  sales_count: number;
  is_bestseller: boolean;
  is_special_deal: boolean;
  is_active: boolean;
  created_at: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  platform_id: number;
  platform_name: string;
  platform_slug: string;
  platform_color: string;
  region_id: number;
  region_name: string;
  region_code: string;
  lowest_price: number;
  original_price: number;
  discount_percent: number;
  offer_count: number;
  in_stock: boolean;
  offers?: ProductOffer[];
  match_score?: number;
}

export interface ProductOffer {
  id: number;
  product_id: number;
  seller_id: number;
  seller_name: string;
  seller_slug: string;
  seller_rating: number;
  seller_sales: number;
  seller_verified: boolean;
  response_time: string;
  region_id: number;
  region_name: string;
  region_code: string;
  price: number;
  original_price: number;
  discount_percent: number;
  stock_quantity: number;
  is_available: boolean;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string;
  image_url: string;
  cta_label: string;
  cta_link: string;
  highlight_text?: string;
  is_active?: boolean | number;
  display_order: number;
}

export interface HomepageSection {
  id: number;
  section_key: string;
  title: string;
  subtitle: string;
  is_enabled: boolean | number;
  display_order: number;
  max_items: number;
}

export interface FilterOption {
  id: number;
  name: string;
  slug?: string;
  code?: string;
  accent_color?: string;
  product_count: number;
}

export interface CatalogFilters {
  platforms: FilterOption[];
  regions: FilterOption[];
  categories: FilterOption[];
  price_range: { min: number; max: number };
}

export interface CartItem {
  id: number;
  product_id: number;
  offer_id: number;
  quantity: number;
  title: string;
  slug: string;
  image_url: string;
  drm_launcher: string;
  platform_name: string;
  region_name: string;
  seller_id: number;
  seller_name: string;
  seller_rating: number;
  unit_price: number;
  original_price: number;
  line_total: number;
  stock_quantity: number;
  is_available: boolean;
}

export interface CartSummary {
  items: CartItem[];
  item_count: number;
  subtotal: number;
  service_fee: number;
  total: number;
}

export interface OrderSummary {
  id: number;
  order_number: string;
  subtotal: number;
  service_fee: number;
  total_amount: number;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  created_at: string;
  payment_method?: string;
  transaction_ref?: string;
  item_count?: number;
  key_count?: number;
  account_name?: string;
  customer_name?: string;
  customer_email?: string;
  payment_status?: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  seller_id: number;
  product_title: string;
  seller_name: string;
  platform_name: string;
  region_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface DigitalKey {
  id: number;
  order_id?: number;
  order_item_id?: number;
  order_number?: string;
  product_id?: number;
  product_title: string;
  image_url?: string;
  platform_name: string;
  drm_launcher?: string;
  seller_name?: string;
  region_name?: string;
  key_code: string;
  is_demo: boolean | number;
  created_at?: string;
}

export interface OrderDetail extends OrderSummary {
  billing_country: string;
  failure_reason?: string | null;
  items: OrderItem[];
  keys: DigitalKey[];
}

export interface Seller {
  id: number;
  name: string;
  slug: string;
  rating: number;
  completed_sales: number;
  verified: boolean | number;
  response_time: string;
}

export interface AdminOverview {
  total_products: number;
  total_sellers: number;
  total_offers: number;
  total_users: number;
  total_orders: number;
  total_revenue: number;
}
