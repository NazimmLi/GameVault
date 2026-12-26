# AI Usage Documentation

This document summarizes how AI assistance contributed to the design, implementation, and verification of the **GameVault** digital gaming marketplace project.

---

## 1. Architecture & System Design
- Designed a clean separation between the **React + TypeScript SPA frontend** (`/src`), the **PHP 8.2+ REST API backend** (`/backend`), and the **MySQL 8 relational schema** (`/database`).
- Normalized the marketplace domain into 14 core relational tables (`users`, `categories`, `platforms`, `regions`, `sellers`, `products`, `product_offers`, `banners`, `homepage_sections`, `cart_items`, `orders`, `order_items`, `payments`, `digital_keys`) plus `user_sessions`, specifically modeling multi-seller pricing per product and immutable order-item snapshots.
- Identified an environment constraint in the hosted Node-only build container (absence of `php` and `mysql` binaries) and introduced a contract-identical SQLite preview server (`server.ts`) alongside the canonical PHP/MySQL codebase without replacing the assignment's required PHP backend.

## 2. Backend & Database Implementation
- Authored `database/schema.sql` with primary keys, foreign key cascades/restrictions, unique constraints (such as `UNIQUE(user_id, offer_id)` on `cart_items` and `UNIQUE(product_id, seller_id, region_id)` on `product_offers`), and query indexes.
- Authored `database/seed.sql` containing 22 products, 4 platforms, 4 regions, 6 sellers, 66 multi-seller offers, promotional banners, and homepage section metadata.
- Implemented modular PHP 8.2+ controllers, models, middleware, and services using native PDO prepared statements, `password_hash()` / `password_verify()`, strict `ORDER BY` allowlists, transactional checkout (`beginTransaction` / `commit` / `rollBack` with `FOR UPDATE` row locking), a mock payment processor (`MockPaymentService`), a Levenshtein typo-tolerant search service (`SearchService`), and clearly labeled simulated `DEMO-XXXX-XXXX-XXXX` key generation (`KeyGenerator`).

## 3. Frontend UI & Visual Design
- Built an Eneba-inspired dark indigo/navy visual identity with Tailwind CSS v4, pairing `Outfit` display headings, `Plus Jakarta Sans` UI copy, and `JetBrains Mono` tabular figures for prices, order numbers, and keys.
- Generated 6 cohesive high-resolution gaming artwork assets (hero banner + 5 vertical cover illustrations) and paired them with custom SVG poster art in `GameCover.tsx` so all 22 seeded titles render cleanly with zero broken images.
- Built modular contexts (`AuthContext`, `CartContext`, `ToastContext`), typed API service layer (`src/services/api.ts`), and responsive pages covering Home, Store, Search, Product Details with Seller Comparison, Cart, Simulated Checkout, Auth, Account/Keys, and RBAC Admin Dashboard.

## 4. Security Hardening & Verification
- Applied security best practices throughout: parameterized SQL queries, server-side price and stock verification during checkout, role-based access control on `/api/admin/*`, URL scheme validation to prevent XSS in product/banner images, confined upload paths, and in-memory Bearer token storage.
- Verified TypeScript compilation (`tsc --noEmit`), Vite production bundling (`vite build`), and live API integration tests across homepage endpoints, catalog filters/sorting, typo-tolerant search, registration/login, cart merge, simulated checkout (both success and simulated decline), key generation, and admin RBAC enforcement.
