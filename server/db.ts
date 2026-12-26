/**
 * Relational SQLite Preview Database Adapter (Node 22 built-in node:sqlite)
 * Mirrors the exact 14-table MySQL schema in /database/schema.sql so the live
 * preview runs real SQL queries, foreign keys, and atomic checkout transactions
 * in environments without PHP/MySQL binaries.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'gamevault-preview.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function generateDemoKey(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () => {
    let s = '';
    for (let i = 0; i < 4; i++) {
      s += alphabet[crypto.randomInt(0, alphabet.length)];
    }
    return s;
  };
  return `DEMO-${seg()}-${seg()}-${seg()}`;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  return `GV-${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
      avatar_initials TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS platforms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      accent_color TEXT NOT NULL DEFAULT '#7c4dff',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS regions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sellers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      rating REAL NOT NULL DEFAULT 4.80,
      completed_sales INTEGER NOT NULL DEFAULT 0,
      verified INTEGER NOT NULL DEFAULT 1,
      response_time TEXT NOT NULL DEFAULT 'Instant delivery',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      platform_id INTEGER NOT NULL REFERENCES platforms(id),
      region_id INTEGER NOT NULL REFERENCES regions(id),
      release_year INTEGER NOT NULL DEFAULT 2025,
      publisher TEXT NOT NULL DEFAULT 'Independent Studio',
      drm_launcher TEXT NOT NULL DEFAULT 'Steam Key',
      rating REAL NOT NULL DEFAULT 4.70,
      sales_count INTEGER NOT NULL DEFAULT 0,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_special_deal INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      seller_id INTEGER NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
      region_id INTEGER NOT NULL REFERENCES regions(id),
      price REAL NOT NULL,
      original_price REAL NOT NULL,
      stock_quantity INTEGER NOT NULL DEFAULT 25,
      is_available INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(product_id, seller_id, region_id)
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      image_url TEXT NOT NULL,
      cta_label TEXT NOT NULL DEFAULT 'Explore Deals',
      cta_link TEXT NOT NULL DEFAULT '/store',
      highlight_text TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS homepage_sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      section_key TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 1,
      max_items INTEGER NOT NULL DEFAULT 8,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      offer_id INTEGER NOT NULL REFERENCES product_offers(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, offer_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      billing_country TEXT NOT NULL DEFAULT 'European Union',
      subtotal REAL NOT NULL,
      service_fee REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'paid', 'failed', 'refunded')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      offer_id INTEGER REFERENCES product_offers(id) ON DELETE SET NULL,
      seller_id INTEGER NOT NULL REFERENCES sellers(id),
      product_title TEXT NOT NULL,
      seller_name TEXT NOT NULL,
      platform_name TEXT NOT NULL,
      region_name TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      line_total REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      payment_method TEXT NOT NULL,
      transaction_ref TEXT NOT NULL UNIQUE,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'EUR',
      status TEXT NOT NULL DEFAULT 'processing' CHECK(status IN ('processing', 'succeeded', 'failed')),
      failure_reason TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS digital_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      order_item_id INTEGER NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      key_code TEXT NOT NULL UNIQUE,
      is_demo INTEGER NOT NULL DEFAULT 1,
      is_revealed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_title ON products(title);
    CREATE INDEX IF NOT EXISTS idx_offers_product ON product_offers(product_id, is_available, price);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_keys_user ON digital_keys(user_id);
  `);

  const existingProducts = db.prepare('SELECT COUNT(*) AS cnt FROM products').get() as { cnt: number };
  if (existingProducts.cnt === 0) {
    seedCatalog();
  }

  // Optional env-configured admin bootstrap (never hardcode plaintext secrets in source)
  const envAdminPass = (process.env.ADMIN_BOOTSTRAP_PASSCODE || '').trim();
  const envAdminEmail = (process.env.ADMIN_BOOTSTRAP_EMAIL || 'admin@gamevault.demo').trim().toLowerCase();
  if (envAdminPass.length >= 8) {
    const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(envAdminEmail) as { id: number } | undefined;
    const hash = hashPassword(envAdminPass);
    if (existingAdmin) {
      db.prepare("UPDATE users SET password_hash = ?, role = 'admin' WHERE id = ?").run(hash, existingAdmin.id);
    } else {
      db.prepare(
        "INSERT INTO users (full_name, email, password_hash, role, avatar_initials) VALUES (?, ?, ?, 'admin', 'AD')"
      ).run('Store Administrator', envAdminEmail, hash);
    }
  }
}

function seedCatalog(): void {
  db.exec('BEGIN');
  try {
    const insCat = db.prepare('INSERT INTO categories (id, name, slug, description) VALUES (?, ?, ?, ?)');
    [
      [1, 'Action RPG', 'action-rpg', 'Story-driven action role-playing epics and open-world adventures'],
      [2, 'Sci-Fi & Cyberpunk', 'sci-fi', 'Futuristic worlds, tactical shooters, and interstellar voyages'],
      [3, 'Racing & Motorsport', 'racing', 'High-precision circuit sims and open-road street racers'],
      [4, 'Strategy & Tactics', 'strategy', 'Grand strategy, turn-based command, and base-building games'],
      [5, 'Adventure & Indie', 'adventure', 'Atmospheric exploration, puzzle-platformers, and indie gems'],
      [6, 'Gift Cards & Subscriptions', 'subscriptions', 'Instant platform wallet top-ups and membership passes'],
    ].forEach((r) => insCat.run(...r));

    const insPlat = db.prepare('INSERT INTO platforms (id, name, slug, accent_color) VALUES (?, ?, ?, ?)');
    [
      [1, 'PC', 'pc', '#7c4dff'],
      [2, 'PlayStation', 'playstation', '#2563eb'],
      [3, 'Xbox', 'xbox', '#16a34a'],
      [4, 'Nintendo Switch', 'nintendo-switch', '#dc2626'],
    ].forEach((r) => insPlat.run(...r));

    const insReg = db.prepare('INSERT INTO regions (id, name, code) VALUES (?, ?, ?)');
    [
      [1, 'Global', 'GLOBAL'],
      [2, 'Europe', 'EU'],
      [3, 'United States', 'US'],
      [4, 'United Kingdom', 'UK'],
    ].forEach((r) => insReg.run(...r));

    const insSeller = db.prepare(
      'INSERT INTO sellers (id, name, slug, rating, completed_sales, verified, response_time) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    [
      [1, 'NordicKeys Digital', 'nordickeys-digital', 4.96, 48210, 1, 'Instant delivery'],
      [2, 'PixelForge Retail', 'pixelforge-retail', 4.91, 31540, 1, 'Instant delivery'],
      [3, 'Vanguard CD-Keys', 'vanguard-cd-keys', 4.88, 22980, 1, 'Under 1 min'],
      [4, 'Aether Gaming Hub', 'aether-gaming-hub', 4.94, 19450, 1, 'Instant delivery'],
      [5, 'Kestrel Direct', 'kestrel-direct', 4.82, 11720, 1, 'Under 2 min'],
      [6, 'Helios Key Vault', 'helios-key-vault', 4.97, 54890, 1, 'Instant delivery'],
    ].forEach((r) => insSeller.run(...r));

    const insProd = db.prepare(`
      INSERT INTO products
        (id, title, slug, description, image_url, category_id, platform_id, region_id, release_year, publisher, drm_launcher, rating, sales_count, is_bestseller, is_special_deal, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const products: Array<[number, string, string, string, string, number, number, number, number, string, string, number, number, number, number, string]> = [
      [1, 'Cyberpunk 2077: Phantom Horizon Edition', 'cyberpunk-2077-phantom-horizon', 'Step into Night City with the complete open-world sci-fi RPG bundle including enhanced cyberware progression, ray-traced visuals, and the full espionage expansion.', '/src/assets/images/cover_chrono_odyssey_1798237976667.jpg', 2, 1, 1, 2024, 'Redline Interactive', 'Steam Key', 4.92, 18420, 1, 1, '2026-11-01 10:00:00'],
      [2, 'Elden Ring: Ashen Eclipse Edition', 'elden-ring-ashen-eclipse', 'Journey across the Lands Between in this dark fantasy action RPG. Master brutal melee combat, arcane sorceries, and colossal gothic citadels solo or in seamless co-op.', '/src/assets/images/cover_ashen_throne_1798237976733.jpg', 1, 1, 1, 2024, 'Obsidian Forge', 'Steam Key', 4.96, 21350, 1, 0, '2026-11-03 10:00:00'],
      [3, 'Apex Velocity GT Motorsport', 'apex-velocity-gt-motorsport', 'Push precision hypercars through rain-slicked mountain hairpins and laser-scanned circuits with dynamic weather physics and 4K 60fps cockpit telemetry.', '/src/assets/images/cover_apex_velocity_1798237977194.jpg', 3, 2, 2, 2025, 'PolyTrack Studios', 'PSN Key', 4.84, 12940, 1, 1, '2026-11-05 10:00:00'],
      [4, 'Starfall Vanguard: Deep Frontier', 'starfall-vanguard-deep-frontier', 'Command a customizable orbital starship across 400 star systems. Chart crystalline moons, negotiate with frontier factions, and engage in zero-gravity fleet battles.', '/src/assets/images/cover_starfall_vanguard_1798237978035.jpg', 2, 3, 1, 2025, 'Orion Works', 'Xbox Live Key', 4.79, 9870, 1, 1, '2026-11-07 10:00:00'],
      [5, 'Verdant Realms: Sky Citadel', 'verdant-realms-sky-citadel', 'Explore windswept emerald highlands and ancient floating temples in a handcrafted adventure filled with clever physics puzzles and orchestral exploration.', '/src/assets/images/cover_verdant_realms_1798237978968.jpg', 5, 4, 1, 2025, 'Kitsune Interactive', 'Nintendo eShop', 4.95, 16210, 1, 0, '2026-11-09 10:00:00'],
      [6, 'Chrono Odyssey: Neo Kyoto', 'chrono-odyssey-neo-kyoto', 'Wield plasma blades and time-dilation implants across rain-soaked rooftops in a high-tempo futuristic action thriller with branching narrative endings.', '/src/assets/images/cover_chrono_odyssey_1798237976667.jpg', 2, 2, 1, 2026, 'Kurogane Soft', 'PSN Key', 4.88, 11400, 1, 1, '2026-11-11 10:00:00'],
      [7, 'Frost Bastion: Northern Siege', 'frost-bastion-northern-siege', 'Lead the last fortified city through an eternal volcanic winter. Balance heat grids, scout frozen ruins, and make unforgiving leadership decisions.', 'art:frost-bastion', 4, 1, 2, 2025, 'Boreal Strategy', 'Steam Key', 4.86, 8640, 1, 0, '2026-11-13 10:00:00'],
      [8, "Baldur's Chronicles: Crown of Ash", 'baldurs-chronicles-crown-of-ash', 'Gather a party of complex companions in a reactive tabletop-inspired RPG where every dialogue roll and tactical spell reshapes the realm.', 'art:crown-of-ash', 1, 1, 1, 2024, 'Runestone Games', 'GOG Key', 4.97, 19800, 1, 0, '2026-11-15 10:00:00'],
      [9, 'Neon Drift Syndicate', 'neon-drift-syndicate', 'Customize twin-turbo street machines and climb underground midnight leagues across coastal expressways with cross-platform multiplayer lobbies.', 'art:neon-drift', 3, 3, 3, 2025, 'Torque Division', 'Xbox Live Key', 4.71, 6120, 0, 1, '2026-11-17 10:00:00'],
      [10, 'Iron Sovereign: Total Command', 'iron-sovereign-total-command', 'Orchestrate grand continental campaigns combining turn-based diplomacy with massive real-time siege warfare across historic empires.', 'art:iron-sovereign', 4, 1, 1, 2024, 'Bastion Interactive', 'Steam Key', 4.81, 7450, 0, 1, '2026-11-19 10:00:00'],
      [11, 'Hollow Lantern: Echoes Below', 'hollow-lantern-echoes-below', 'Descend into a luminous subterranean kingdom of clockwork caverns in a precision hand-drawn metroidvania with 40+ boss encounters.', 'art:hollow-lantern', 5, 4, 2, 2025, 'Mothlight Studio', 'Nintendo eShop', 4.93, 14100, 1, 0, '2026-11-21 10:00:00'],
      [12, 'Helldrop Protocol: Orbital Squad', 'helldrop-protocol-orbital-squad', 'Coordinate four-player tactical drop missions against alien swarms using orbital artillery, mech drops, and destructible planetary outposts.', 'art:helldrop-protocol', 2, 2, 1, 2025, 'Valkyrie Games', 'PSN Key', 4.89, 15200, 1, 1, '2026-11-23 10:00:00'],
      [13, 'PlayStation Store €50 Wallet Top-Up', 'playstation-store-50-eu', 'Instant digital PlayStation Store voucher redeemable on European PSN accounts for full games, DLC expansions, and PS Plus renewals.', 'art:psn-wallet', 6, 2, 2, 2026, 'Sony Network', 'PSN Voucher', 4.98, 24500, 1, 0, '2026-11-25 10:00:00'],
      [14, 'Xbox Game Pass Ultimate — 3 Months', 'xbox-game-pass-ultimate-3m', 'Unlock hundreds of console and PC titles on day one, cloud streaming access, and online multiplayer perks with a 90-day membership key.', 'art:xbox-pass', 6, 3, 1, 2026, 'Xbox Digital', 'Xbox Live Key', 4.94, 22100, 1, 1, '2026-11-27 10:00:00'],
      [15, 'Nintendo eShop $35 Gift Card', 'nintendo-eshop-35-us', 'Add $35 directly to your United States Nintendo eShop balance for first-party exclusives, indie releases, and expansion passes.', 'art:nintendo-card', 6, 4, 3, 2026, 'Nintendo Digital', 'Nintendo eShop', 4.96, 17300, 0, 0, '2026-12-01 10:00:00'],
      [16, 'Solstice Horizon: Drift Archipelago', 'solstice-horizon-drift-archipelago', 'Sail a modular sky-skiff between floating island sanctuaries, harvesting storm crystals and restoring ancient wind turbines.', 'art:solstice-horizon', 5, 4, 1, 2026, 'Loom & Compass', 'Nintendo eShop', 4.85, 5320, 0, 1, '2026-12-04 10:00:00'],
      [17, 'Valhalla Steel: Blades of Skald', 'valhalla-steel-blades-of-skald', 'Forge runic weaponry and raid mist-shrouded fjords in a mythic Nordic action RPG with brutal parry-driven combat.', '/src/assets/images/cover_ashen_throne_1798237976733.jpg', 1, 2, 4, 2025, 'Skaldic Works', 'PSN Key', 4.77, 6890, 0, 1, '2026-12-07 10:00:00'],
      [18, 'Quantum Siege: Tactical Breach', 'quantum-siege-tactical-breach', 'Plan synchronized 5v5 counter-infiltration operations with destructible architecture, drone reconnaissance, and ranked seasonal ladders.', 'art:quantum-siege', 2, 1, 1, 2026, 'ZeroFrame Labs', 'Steam Key', 4.74, 8110, 0, 1, '2026-12-10 10:00:00'],
      [19, 'Grand Touring Rally 26', 'grand-touring-rally-26', 'Conquer gravel stages from Finland to Monte Carlo with authentic co-driver pace notes, tire degradation, and full wheel force-feedback.', '/src/assets/images/cover_apex_velocity_1798237977194.jpg', 3, 1, 2, 2026, 'Apex Codemasters', 'Steam Key', 4.82, 4950, 0, 0, '2026-12-14 10:00:00'],
      [20, 'Aethelgard: Guild Architect', 'aethelgard-guild-architect', 'Design thriving medieval trade towns, optimize supply chains, and defend caravan routes in a deeply relaxing city-building simulator.', 'art:aethelgard-guild', 4, 1, 1, 2026, 'Hearthstone Guild', 'Steam Key', 4.88, 5780, 0, 0, '2026-12-17 10:00:00'],
      [21, 'Nebula Drifter: Zero Sector', 'nebula-drifter-zero-sector', 'Pilot agile interceptor craft through asteroid salvage belts in a fast-paced roguelite space shooter with deep ship loadouts.', '/src/assets/images/cover_starfall_vanguard_1798237978035.jpg', 2, 3, 2, 2026, 'Pulsar Interactive', 'Xbox Live Key', 4.80, 4120, 0, 1, '2026-12-20 10:00:00'],
      [22, 'Lanternkeep: Fables of Mist', 'lanternkeep-fables-of-mist', 'Unravel a cozy hand-painted mystery across an autumn coastal village with dynamic weather, alchemy crafting, and heartwarming quests.', '/src/assets/images/cover_verdant_realms_1798237978968.jpg', 5, 4, 4, 2026, 'Pinecone Studio', 'Nintendo eShop', 4.91, 3890, 0, 0, '2026-12-24 10:00:00'],
    ];
    products.forEach((p) => insProd.run(...p));

    const insOffer = db.prepare(
      'INSERT INTO product_offers (product_id, seller_id, region_id, price, original_price, stock_quantity, is_available) VALUES (?, ?, ?, ?, ?, ?, 1)'
    );
    const offers: Array<[number, number, number, number, number, number]> = [
      [1, 1, 1, 19.99, 59.99, 42], [1, 2, 1, 21.50, 59.99, 28], [1, 3, 1, 23.99, 59.99, 19],
      [2, 6, 1, 34.99, 59.99, 55], [2, 1, 1, 36.49, 59.99, 34], [2, 4, 1, 38.90, 59.99, 22],
      [3, 2, 2, 27.49, 69.99, 31], [3, 6, 2, 29.99, 69.99, 18], [3, 5, 2, 31.20, 69.99, 12],
      [4, 4, 1, 24.99, 59.99, 40], [4, 1, 1, 26.80, 59.99, 25], [4, 3, 1, 28.50, 59.99, 15],
      [5, 6, 1, 39.99, 59.99, 38], [5, 2, 1, 41.90, 59.99, 20], [5, 5, 1, 43.50, 59.99, 16],
      [6, 1, 1, 31.99, 69.99, 29], [6, 4, 1, 33.49, 69.99, 21], [6, 6, 1, 35.00, 69.99, 14],
      [7, 3, 2, 18.49, 39.99, 44], [7, 1, 2, 19.90, 39.99, 27], [7, 5, 2, 21.40, 39.99, 19],
      [8, 6, 1, 42.99, 59.99, 50], [8, 2, 1, 44.50, 59.99, 30], [8, 4, 1, 46.99, 59.99, 18],
      [9, 5, 3, 14.99, 49.99, 36], [9, 2, 3, 16.49, 49.99, 24], [9, 3, 3, 17.99, 49.99, 11],
      [10, 1, 1, 16.99, 49.99, 47], [10, 3, 1, 18.25, 49.99, 22], [10, 6, 1, 19.80, 49.99, 17],
      [11, 4, 2, 12.99, 24.99, 60], [11, 6, 2, 13.79, 24.99, 35], [11, 1, 2, 14.99, 24.99, 20],
      [12, 2, 1, 25.99, 39.99, 39], [12, 6, 1, 27.49, 39.99, 28], [12, 4, 1, 29.00, 39.99, 15],
      [13, 6, 2, 44.99, 50.00, 120], [13, 1, 2, 45.89, 50.00, 85], [13, 2, 2, 46.50, 50.00, 64],
      [14, 1, 1, 26.99, 44.99, 95], [14, 6, 1, 28.49, 44.99, 72], [14, 3, 1, 29.99, 44.99, 40],
      [15, 4, 3, 30.99, 35.00, 80], [15, 6, 3, 31.79, 35.00, 52], [15, 2, 3, 32.49, 35.00, 33],
      [16, 2, 1, 17.49, 34.99, 32], [16, 4, 1, 18.99, 34.99, 21], [16, 5, 1, 20.50, 34.99, 14],
      [17, 3, 4, 21.99, 59.99, 27], [17, 1, 4, 23.49, 59.99, 19], [17, 6, 4, 25.00, 59.99, 11],
      [18, 5, 1, 15.99, 39.99, 45], [18, 1, 1, 17.29, 39.99, 30], [18, 4, 1, 18.90, 39.99, 22],
      [19, 6, 2, 32.99, 49.99, 29], [19, 2, 2, 34.50, 49.99, 18], [19, 3, 2, 36.20, 49.99, 12],
      [20, 4, 1, 19.49, 29.99, 51], [20, 1, 1, 20.99, 29.99, 33], [20, 5, 1, 22.49, 29.99, 18],
      [21, 3, 2, 13.49, 29.99, 43], [21, 2, 2, 14.99, 29.99, 26], [21, 6, 2, 16.20, 29.99, 19],
      [22, 6, 4, 21.49, 29.99, 37], [22, 4, 4, 22.90, 29.99, 24], [22, 1, 4, 24.50, 29.99, 15],
    ];
    offers.forEach((o) => insOffer.run(...o));

    const insBanner = db.prepare(
      'INSERT INTO banners (title, subtitle, image_url, cta_label, cta_link, highlight_text, is_active, display_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
    );
    insBanner.run(
      'Winter Vault Deals — Up to 70% Off Instant Keys',
      'Compare verified global sellers on Cyberpunk 2077, Elden Ring, Starfall Vanguard, and top console vouchers with instant simulated delivery.',
      '/src/assets/images/hero_cyber_horizon_1798237975225.jpg',
      'Explore Store Deals',
      '/store?sort=bestselling',
      'Verified Multi-Seller Offers · Instant Delivery',
      1
    );
    insBanner.run(
      'Next-Gen RPG Essentials',
      'Hand-picked dark fantasy and sci-fi epics with transparent multi-seller price comparison across PC, PlayStation, Xbox, and Nintendo Switch.',
      '/src/assets/images/cover_ashen_throne_1798237976733.jpg',
      'Browse Action RPGs',
      '/store?category=action-rpg',
      'Compare Verified Sellers',
      2
    );

    const insSec = db.prepare(
      'INSERT INTO homepage_sections (section_key, title, subtitle, is_enabled, display_order, max_items) VALUES (?, ?, ?, 1, ?, ?)'
    );
    insSec.run('bestsellers', 'Best Sellers', 'Most-purchased digital keys across verified marketplace sellers', 1, 8);
    insSec.run('deals', 'Special Deals', 'Deepest live discounts calculated directly from seller offers', 2, 4);
    insSec.run('platforms', 'Browse by Platform', 'Jump straight into keys for your preferred gaming ecosystem', 3, 4);
    insSec.run('recent', 'Recently Added', 'Freshly listed releases and platform vouchers added to the vault', 4, 4);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
