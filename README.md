# GameVault — Eneba-Inspired Digital Gaming Marketplace

GameVault is a full-stack digital gaming marketplace inspired by the visual language and multi-seller comparison experience of Eneba. Visitors can browse dynamically assembled storefront sections, filter and sort products across platforms and regions, search with typo tolerance, compare offers from multiple verified sellers on every product page, manage a persistent shopping cart, complete transactional simulated checkout, receive clearly labeled `DEMO` digital keys, and manage the entire marketplace via a role-protected Admin Dashboard.

---

## 1. Main Features

- **Dynamic Homepage**: Assembled from dedicated backend API endpoints (`/api/homepage/banner`, `/api/homepage/sections`, `/api/homepage/bestsellers`, `/api/homepage/deals`, `/api/homepage/recent`, `/api/products/filters`) with zero hardcoded catalog items.
- **Full Store Catalog**: Multi-facet backend filtering (Platform, Region, Category, Min/Max Price, In-Stock availability, Title search), 5 sorting modes (`bestselling`, `price_asc`, `price_desc`, `rating`, `newest`), live matching count, clear filters, and server pagination.
- **Typo-Tolerant Global Search**: Live header search bar with debounced suggestions plus dedicated `/search` results page combining SQL partial matching and Levenshtein edit-distance scoring (e.g., searching `cyberpnk` matches *Cyberpunk 2077*).
- **Multi-Seller Offer Comparison**: Every product details page lists all seller offers from the database with seller rating, completed sales, delivery speed, region, stock availability, price, and per-seller Add to Cart controls.
- **Persistent Hybrid Shopping Cart**: Database-backed cart for signed-in users (`cart_items`), `localStorage` cart for guests, automatic merge via `POST /api/cart/merge` upon sign-in, and duplicate product+seller prevention.
- **Transactional Simulated Checkout**: Requires authentication, verifies live seller prices and stock server-side inside an atomic SQL transaction, supports both simulated approval and simulated decline test mode, records immutable price snapshots in `order_items`, and generates unique clearly labeled `DEMO-XXXX-XXXX-XXXX` activation keys.
- **Authentication & User Dashboard**: Registration and sign-in with bcrypt (`password_hash` / `password_verify` in PHP) and SHA-256 hashed Bearer tokens, Account Dashboard with reveal/copy Digital Keys vault, Order History with itemized receipts, and profile/password settings.
- **RBAC Admin Dashboard**: Server-enforced administrator controls for Products (create/edit/delete + cover upload), Sellers & Offers, Orders, Users, and Homepage CMS (hero banners & section ordering/visibility).

---

## 2. Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide React |
| **Primary Backend** | PHP 8.2+ REST API (`/backend`), Native PDO Prepared Statements, `password_hash()` / `password_verify()` |
| **Primary Database** | MySQL 8.0+ (`/database/schema.sql`, `/database/seed.sql`) — 14 normalized tables + `user_sessions` |
| **Live Preview Adapter** | Node.js 22 + built-in `node:sqlite` (`server.ts`) — strictly for preview runtimes lacking PHP/MySQL binaries |

> **Environment Transparency Note**: The canonical assignment backend is implemented in **PHP 8.2+ with MySQL PDO** under `/backend` and `/database`. Because hosted Node-only preview environments do not include PHP or MySQL binaries, `server.ts` provides a contract-identical relational SQLite preview server so the React frontend can be previewed and end-to-end tested immediately. Pointing `VITE_PHP_BACKEND_URL=http://localhost:8000` (or `VITE_API_BASE_URL=http://localhost:8000`) connects the exact same React frontend directly to the PHP 8.2+ + MySQL backend with zero frontend code changes.

---

## 3. Architecture Overview

```text
├── backend/                     # Canonical PHP 8.2+ REST API
│   ├── config/                  # Env loader & PDO MySQL connection singleton
│   ├── controllers/             # Auth, Homepage, Product, Cart, Checkout, User, Admin
│   ├── database/                # CLI demo password reset helper
│   ├── middleware/              # Bearer session authentication & RBAC guards
│   ├── models/                  # Reusable parameterized SQL product & offer queries
│   ├── public/                  # Front controller (index.php) & Apache .htaccess
│   ├── routes/                  # REST URL dispatcher (api.php)
│   ├── services/                # MockPaymentService & Levenshtein SearchService
│   └── utils/                   # Response JSON/CORS helper, Validator, KeyGenerator
├── database/
│   ├── schema.sql               # Normalized 14-table MySQL 8 schema + indexes & FKs
│   └── seed.sql                 # 22 products, 66 multi-seller offers, 6 sellers, banners
├── src/                         # React + TypeScript Frontend
│   ├── assets/images/           # Generated AAA game artwork assets
│   ├── components/              # ProductCard, GameCover, GlobalSearchBar, UiStates
│   ├── context/                 # AuthContext, CartContext, ToastContext
│   ├── layouts/                 # Responsive MainLayout (header, mobile drawer, footer)
│   ├── pages/                   # Home, Store, Search, ProductDetail, Cart, Checkout, Auth, Account, Admin, Info
│   ├── services/                # Typed HTTP client (src/services/api.ts)
│   └── types/                   # Shared TypeScript interfaces
├── server.ts & server/db.ts     # Contract-identical SQLite preview host (port 3000)
├── API_DOCUMENTATION.md         # Complete REST API contract reference
└── AI_USAGE.md                  # Transparent AI contribution log
```

---

## 4. Database Schema Summary

`database/schema.sql` defines a normalized relational schema (3NF) with InnoDB foreign keys, unique constraints, and performance indexes:

1. `users` (+ `user_sessions`) — Accounts, bcrypt password hashes, `customer`/`admin` roles, hashed session tokens.
2. `categories`, `platforms`, `regions` — Normalized catalog taxonomies (`PC`, `PlayStation`, `Xbox`, `Nintendo Switch`; `Global`, `Europe`, `United States`, `United Kingdom`).
3. `sellers` — Verified digital key merchants with ratings, completed sales, and fulfillment speed.
4. `products` — Core catalog metadata, DRM/launcher, publisher, release year, bestseller/deal flags.
5. `product_offers` — Many-to-many pricing table linking `products`, `sellers`, and `regions` with `UNIQUE(product_id, seller_id, region_id)`, live price, MSRP, and stock quantity.
6. `banners` & `homepage_sections` — Admin-managed hero promotions and homepage layout configuration.
7. `cart_items` — Persistent user carts with `UNIQUE(user_id, offer_id)` preventing duplicate product+seller rows.
8. `orders` & `order_items` — Immutable purchase snapshots storing product title, seller name, and unit price at checkout time.
9. `payments` — Simulated payment audit trail (`SIM-...` references, never storing card numbers).
10. `digital_keys` — Clearly labeled simulated `DEMO-XXXX-XXXX-XXXX` codes linked to orders, order items, and owning users.

---

## 5. Local Installation & Running with PHP 8.2+ and MySQL 8

### Prerequisites
- PHP 8.2+ with `pdo_mysql` and `fileinfo` extensions
- MySQL 8.0+ (or MariaDB 10.6+)
- Node.js 20+ & npm

### Step 1: Configure Environment Variables (PHP + MySQL only)
```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your local MySQL credentials (DB_HOST, DB_NAME, DB_USER, DB_PASS)
```

### Step 2: Create & Seed MySQL Database
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p gamevault < database/seed.sql
```

### Step 3: Start the PHP 8.2+ REST API Backend
```bash
php -S localhost:8000 -t backend/public backend/public/index.php
```
Verify health: `curl http://localhost:8000/api/health`

### Step 4: Start the React Frontend Connected to PHP
```bash
npm install
VITE_PHP_BACKEND_URL=http://localhost:8000 npm run dev:frontend
```
Open `http://localhost:3000`. All `/api/*` requests are proxied directly to your running PHP 8.2+ backend.

### Alternative: Hosted Node Preview Mode (No local PHP/MySQL needed)
```bash
npm install
npm run dev
```

---

## 6. Demo Credentials

### Local MySQL Seed (`database/seed.sql`)
- **Demo Customer**: `alex@gamevault.demo` / `password`
- **Demo Admin**: `admin@gamevault.demo` / `password`
- To set custom bcrypt passwords in MySQL:
  ```bash
  php backend/database/reset_demo_passwords.php MyCustomerPass123 MyAdminPass123
  ```

### Hosted Preview Mode (`server.ts`)
- No plaintext admin password is hardcoded in the server source.
- Register any customer account on `/register`, or use the one-time **First-Run Administrator Setup** panel on `/login` (which hashes your chosen password with `scrypt` and locks itself once claimed). You may also set `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSCODE` in environment secrets.

---

## 7. Testing Instructions

1. **Homepage**: Open `/` and verify Hero Banner, Best Sellers, Special Deals, Platforms, and Recently Added load from separate `/api/homepage/*` network requests.
2. **Catalog & Filters**: Open `/store`, filter by Platform (`PC`), Region (`GLOBAL`), Price (`15`–`40`), and switch Sort (`Price: Low to High`, `Highest Rated`).
3. **Typo-Tolerant Search**: Type `cyberpnk` or `eldn` into the top search bar to verify live dropdown suggestions and `/search` results.
4. **Offer Comparison**: Open *Cyberpunk 2077* (`/products/1`) and compare 3 sellers (*NordicKeys Digital*, *PixelForge Retail*, *Vanguard CD-Keys*).
5. **Cart & Merge**: Add an item as a guest, register a new account on `/register`, and verify the guest cart automatically merges into your database cart.
6. **Simulated Checkout**: Proceed to `/checkout`, test the **Simulate failed payment** checkbox to observe declined handling, then uncheck it and complete purchase to receive `DEMO-XXXX-XXXX-XXXX` keys.
7. **Account & Keys**: Visit `/account` to reveal/copy keys and inspect itemized order receipts.
8. **Admin RBAC**: Visit `/admin` as a regular customer (blocked with 403 / access denied), then sign in as an admin to add/edit products, update offers, and edit the live Homepage Hero Banner.

---

## 8. Deployment Guide

- **PHP + MySQL Production**: Deploy `/backend/public` as the webroot on Apache (`.htaccess` included) or Nginx + PHP-FPM connected to a managed MySQL 8 instance; build the frontend (`npm run build`) with `VITE_API_BASE_URL=https://api.yourdomain.com` and serve `dist/` on any static host or CDN.
- **Containerized Full-Stack Preview**: `npm run build && NODE_ENV=production npm start` serves the production bundle and API on port 3000.

---

## 9. Known Limitations

- **PHP/MySQL Execution Inside AI Studio Sandbox**: The AI Studio build container only ships Node.js 22 (no PHP or MySQL binaries), so PHP files could not be executed directly inside the sandbox container; the live preview uses the contract-identical SQLite adapter (`server.ts`) while the PHP 8.2+ + MySQL codebase is provided in full under `/backend` and `/database` for local/server PHP evaluation.
- **Simulated Payments Only**: Payment authorization and `DEMO-XXXX-XXXX-XXXX` activation keys are strictly simulated for university coursework.
- **In-Memory Session Token**: Auth Bearer tokens are intentionally held in JavaScript memory (not `localStorage`) for XSS resilience, meaning a full browser reload requires signing in again unless HttpOnly cookies are enabled for same-origin deployments.
