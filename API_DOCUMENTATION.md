# GameVault REST API Documentation

All responses return JSON with the consistent envelope:

```json
{
  "success": true,
  "data": { ... },
  "meta": { ... }
}
```

Errors return an appropriate HTTP status code (`400`, `401`, `402`, `403`, `404`, `409`, `413`, `415`, `422`, `500`):

```json
{
  "success": false,
  "error": "Human-readable error message"
}
```

Authenticated endpoints require the header:
`Authorization: Bearer <session_token>`

---

## 1. Authentication

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a `customer` account (`full_name`, `email`, `password`, `confirm_password`). Hashes password via `password_hash()`. |
| `POST` | `/api/auth/login` | Public | Verify credentials (`email`, `password`) via `password_verify()` and issue Bearer token. |
| `POST` | `/api/auth/logout` | Bearer | Revoke current session token from `user_sessions`. |
| `GET` | `/api/auth/me` | Bearer | Return the currently authenticated user profile. |
| `GET` | `/api/auth/admin-status` | Public | Check whether an admin account already exists (`has_admin`, `can_claim_admin`). |
| `POST` | `/api/auth/claim-admin` | Public (one-time) | Create initial admin account only when no admin exists and env passcode is unset. Locks permanently afterward. |

---

## 2. Homepage (Separate Dynamic Section Endpoints)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/homepage/banner` | Public | Returns active hero promotional banners ordered by `display_order`. |
| `GET` | `/api/homepage/sections` | Public | Returns enabled homepage sections (`bestsellers`, `deals`, `platforms`, `recent`) with titles and limits. |
| `GET` | `/api/homepage/bestsellers` | Public | Returns top-selling products with lowest live seller price and discount percentage. |
| `GET` | `/api/homepage/deals` | Public | Returns products flagged as special deals sorted by highest percentage discount. |
| `GET` | `/api/homepage/recent` | Public | Returns newest products ordered by `created_at DESC`. |

---

## 3. Store Catalog, Search & Multi-Seller Offers

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Public | Filterable, sortable, paginated catalog. Query params: `platform`, `region`, `category`, `min_price`, `max_price`, `available`, `q`, `sort` (`bestselling`, `price_asc`, `price_desc`, `rating`, `newest`), `page`, `limit`. |
| `GET` | `/api/products/filters` | Public | Returns available platforms, regions, categories (with counts), and active price bounds. |
| `GET` | `/api/products/search` | Public | Partial + typo-tolerant Levenshtein search (`?q=cyberpnk&limit=12`). |
| `GET` | `/api/products/{id}` | Public | Full product specifications plus embedded `offers` array. |
| `GET` | `/api/products/{id}/offers` | Public | All seller offers for a product sorted by availability and lowest price. |

---

## 4. Shopping Cart

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/cart` | Bearer | Fetch current user's database cart with subtotal, fee, and total. |
| `POST` | `/api/cart` | Bearer | Add or increment a seller offer (`{ "offer_id": 1, "quantity": 1 }`). Prevents duplicate `(user_id, offer_id)` rows. |
| `PUT` | `/api/cart/{id}` | Bearer | Update line item quantity (`{ "quantity": 2 }`); setting `<= 0` removes the item. |
| `DELETE` | `/api/cart/{id}` | Bearer | Remove a line item from the user's cart. |
| `POST` | `/api/cart/merge` | Bearer | Merge guest `localStorage` cart array (`{ "items": [{ "offer_id": 1, "quantity": 1 }] }`) after login. |

---

## 5. Checkout, Orders & User Account

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/checkout` | Bearer | Transactional simulated checkout (`customer_name`, `customer_email`, `billing_country`, `payment_method`, optional `simulate_failure`). Verifies live DB prices & stock server-side, records `orders`, `order_items`, `payments`, generates `DEMO-XXXX-XXXX-XXXX` keys, decrements stock, and clears cart. Returns `201` on success or `402` on simulated decline. |
| `GET` | `/api/orders` | Bearer | List authenticated user's order history. |
| `GET` | `/api/orders/{id}` | Bearer (Owner/Admin) | Detailed order receipt with itemized price snapshots and issued simulated keys. |
| `GET` | `/api/user/profile` | Bearer | Return profile and lifetime stats (`paid_orders`, `total_spent`, `total_keys`). |
| `PUT` | `/api/user/profile` | Bearer | Update `full_name` and optionally change password (verifying `current_password`). |
| `GET` | `/api/user/keys` | Bearer | Return all simulated DEMO digital keys owned by the authenticated user. |

---

## 6. Admin Endpoints (Role-Based Access Control)

All endpoints below require `Authorization: Bearer <token>` belonging to a user with `role = 'admin'`. Normal customers receive `403 Forbidden`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/overview` | Dashboard KPIs (products, sellers, offers, users, orders, paid revenue). |
| `GET` / `POST` | `/api/admin/products` | List all products or create a new catalog item. |
| `PUT` / `DELETE` | `/api/admin/products/{id}` | Update or delete a product. |
| `POST` | `/api/admin/upload` | Upload validated JPEG/PNG/WebP cover artwork (max 2 MB). |
| `GET` / `POST` | `/api/admin/sellers` | List or add marketplace sellers. |
| `PUT` | `/api/admin/sellers/{id}` | Update seller metadata or verification status. |
| `GET` / `POST` | `/api/admin/offers` | List or publish multi-seller product offers. |
| `PUT` / `DELETE` | `/api/admin/offers/{id}` | Update offer price, stock, availability, or remove offer. |
| `GET` | `/api/admin/orders` | View all customer orders and simulated payment statuses. |
| `GET` | `/api/admin/users` | View registered users, roles, order counts, and lifetime spend. |
| `GET` | `/api/admin/homepage` | Fetch banners and homepage section configuration. |
| `PUT` | `/api/admin/banners/{id}` | Update hero promotional banner copy, CTA, image, or active status. |
| `PUT` | `/api/admin/sections/{id}` | Update homepage section title, subtitle, max items, order, or enabled state. |
