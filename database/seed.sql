-- ============================================================================
-- GameVault Digital Gaming Marketplace — MySQL 8.0+ Realistic Seed Data
-- Includes: 4 platforms, 4 regions, 6 categories, 6 sellers, 22 products,
--           66 multi-seller offers, 3 banners, 4 homepage sections,
--           and local MySQL demo user & admin accounts (bcrypt hashed).
-- ============================================================================

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET CHARACTER SET utf8mb4;

USE `gamevault`;

-- Local University Demo Accounts (bcrypt cost 10 hash for "password"):
--   Demo Customer: alex@gamevault.demo / password
--   Demo Admin:    admin@gamevault.demo / password
-- Run `php backend/database/reset_demo_passwords.php` to customize credentials.
-- IMPORTANT: Change these credentials before deploying to a public server.
INSERT INTO `users` (`id`, `full_name`, `email`, `password_hash`, `role`, `avatar_initials`) VALUES
  (1, 'Alex Rivera', 'alex@gamevault.demo', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', 'AR'),
  (2, 'Elena Vance', 'admin@gamevault.demo', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'EV');

-- Categories
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES
  (1, 'Action RPG', 'action-rpg', 'Story-driven action role-playing epics and open-world adventures'),
  (2, 'Sci-Fi & Cyberpunk', 'sci-fi', 'Futuristic worlds, tactical shooters, and interstellar voyages'),
  (3, 'Racing & Motorsport', 'racing', 'High-precision circuit sims and open-road street racers'),
  (4, 'Strategy & Tactics', 'strategy', 'Grand strategy, turn-based command, and base-building games'),
  (5, 'Adventure & Indie', 'adventure', 'Atmospheric exploration, puzzle-platformers, and indie gems'),
  (6, 'Gift Cards & Subscriptions', 'subscriptions', 'Instant platform wallet top-ups and membership passes');

-- Platforms (4 primary platforms)
INSERT INTO `platforms` (`id`, `name`, `slug`, `accent_color`) VALUES
  (1, 'PC', 'pc', '#7c4dff'),
  (2, 'PlayStation', 'playstation', '#2563eb'),
  (3, 'Xbox', 'xbox', '#16a34a'),
  (4, 'Nintendo Switch', 'nintendo-switch', '#dc2626');

-- Regions (4 regions)
INSERT INTO `regions` (`id`, `name`, `code`) VALUES
  (1, 'Global', 'GLOBAL'),
  (2, 'Europe', 'EU'),
  (3, 'United States', 'US'),
  (4, 'United Kingdom', 'UK');

-- Sellers (6 verified marketplace merchants)
INSERT INTO `sellers` (`id`, `name`, `slug`, `rating`, `completed_sales`, `verified`, `response_time`) VALUES
  (1, 'NordicKeys Digital', 'nordickeys-digital', 4.96, 48210, 1, 'Instant delivery'),
  (2, 'PixelForge Retail', 'pixelforge-retail', 4.91, 31540, 1, 'Instant delivery'),
  (3, 'Vanguard CD-Keys', 'vanguard-cd-keys', 4.88, 22980, 1, 'Under 1 min'),
  (4, 'Aether Gaming Hub', 'aether-gaming-hub', 4.94, 19450, 1, 'Instant delivery'),
  (5, 'Kestrel Direct', 'kestrel-direct', 4.82, 11720, 1, 'Under 2 min'),
  (6, 'Helios Key Vault', 'helios-key-vault', 4.97, 54890, 1, 'Instant delivery');

-- Products (22 rich products across all platforms, regions, and categories)
INSERT INTO `products` (`id`, `title`, `slug`, `description`, `image_url`, `category_id`, `platform_id`, `region_id`, `release_year`, `publisher`, `drm_launcher`, `rating`, `sales_count`, `is_bestseller`, `is_special_deal`, `is_active`) VALUES
  (1, 'Cyberpunk 2077: Phantom Horizon Edition', 'cyberpunk-2077-phantom-horizon', 'Step into Night City with the complete open-world sci-fi RPG bundle including enhanced cyberware progression, ray-traced visuals, and the full espionage expansion.', '/src/assets/images/cover_chrono_odyssey_1798237976667.jpg', 2, 1, 1, 2024, 'Redline Interactive', 'Steam Key', 4.92, 18420, 1, 1, 1),
  (2, 'Elden Ring: Ashen Eclipse Edition', 'elden-ring-ashen-eclipse', 'Journey across the Lands Between in this dark fantasy action RPG. Master brutal melee combat, arcane sorceries, and colossal gothic citadels solo or in seamless co-op.', '/src/assets/images/cover_ashen_throne_1798237976733.jpg', 1, 1, 1, 2024, 'Obsidian Forge', 'Steam Key', 4.96, 21350, 1, 0, 1),
  (3, 'Apex Velocity GT Motorsport', 'apex-velocity-gt-motorsport', 'Push precision hypercars through rain-slicked mountain hairpins and laser-scanned circuits with dynamic weather physics and 4K 60fps cockpit telemetry.', '/src/assets/images/cover_apex_velocity_1798237977194.jpg', 3, 2, 2, 2025, 'PolyTrack Studios', 'PSN Key', 4.84, 12940, 1, 1, 1),
  (4, 'Starfall Vanguard: Deep Frontier', 'starfall-vanguard-deep-frontier', 'Command a customizable orbital starship across 400 star systems. Chart crystalline moons, negotiate with frontier factions, and engage in zero-gravity fleet battles.', '/src/assets/images/cover_starfall_vanguard_1798237978035.jpg', 2, 3, 1, 2025, 'Orion Works', 'Xbox Live Key', 4.79, 9870, 1, 1, 1),
  (5, 'Verdant Realms: Sky Citadel', 'verdant-realms-sky-citadel', 'Explore windswept emerald highlands and ancient floating temples in a handcrafted adventure filled with clever physics puzzles and orchestral exploration.', '/src/assets/images/cover_verdant_realms_1798237978968.jpg', 5, 4, 1, 2025, 'Kitsune Interactive', 'Nintendo eShop', 4.95, 16210, 1, 0, 1),
  (6, 'Chrono Odyssey: Neo Kyoto', 'chrono-odyssey-neo-kyoto', 'Wield plasma blades and time-dilation implants across rain-soaked rooftops in a high-tempo futuristic action thriller with branching narrative endings.', '/src/assets/images/cover_chrono_odyssey_1798237976667.jpg', 2, 2, 1, 2026, 'Kurogane Soft', 'PSN Key', 4.88, 11400, 1, 1, 1),
  (7, 'Frost Bastion: Northern Siege', 'frost-bastion-northern-siege', 'Lead the last fortified city through an eternal volcanic winter. Balance heat grids, scout frozen ruins, and make unforgiving leadership decisions.', 'art:frost-bastion', 4, 1, 2, 2025, 'Boreal Strategy', 'Steam Key', 4.86, 8640, 1, 0, 1),
  (8, 'Baldur''s Chronicles: Crown of Ash', 'baldurs-chronicles-crown-of-ash', 'Gather a party of complex companions in a reactive tabletop-inspired RPG where every dialogue roll and tactical spell reshapes the realm.', 'art:crown-of-ash', 1, 1, 1, 2024, 'Runestone Games', 'GOG Key', 4.97, 19800, 1, 0, 1),
  (9, 'Neon Drift Syndicate', 'neon-drift-syndicate', 'Customize twin-turbo street machines and climb underground midnight leagues across coastal expressways with cross-platform multiplayer lobbies.', 'art:neon-drift', 3, 3, 3, 2025, 'Torque Division', 'Xbox Live Key', 4.71, 6120, 0, 1, 1),
  (10, 'Iron Sovereign: Total Command', 'iron-sovereign-total-command', 'Orchestrate grand continental campaigns combining turn-based diplomacy with massive real-time siege warfare across historic empires.', 'art:iron-sovereign', 4, 1, 1, 2024, 'Bastion Interactive', 'Steam Key', 4.81, 7450, 0, 1, 1),
  (11, 'Hollow Lantern: Echoes Below', 'hollow-lantern-echoes-below', 'Descend into a luminous subterranean kingdom of clockwork caverns in a precision hand-drawn metroidvania with 40+ boss encounters.', 'art:hollow-lantern', 5, 4, 2, 2025, 'Mothlight Studio', 'Nintendo eShop', 4.93, 14100, 1, 0, 1),
  (12, 'Helldrop Protocol: Orbital Squad', 'helldrop-protocol-orbital-squad', 'Coordinate four-player tactical drop missions against alien swarms using orbital artillery, mech drops, and destructible planetary outposts.', 'art:helldrop-protocol', 2, 2, 1, 2025, 'Valkyrie Games', 'PSN Key', 4.89, 15200, 1, 1, 1),
  (13, 'PlayStation Store €50 Wallet Top-Up', 'playstation-store-50-eu', 'Instant digital PlayStation Store voucher redeemable on European PSN accounts for full games, DLC expansions, and PS Plus renewals.', 'art:psn-wallet', 6, 2, 2, 2026, 'Sony Network', 'PSN Voucher', 4.98, 24500, 1, 0, 1),
  (14, 'Xbox Game Pass Ultimate — 3 Months', 'xbox-game-pass-ultimate-3m', 'Unlock hundreds of console and PC titles on day one, cloud streaming access, and online multiplayer perks with a 90-day membership key.', 'art:xbox-pass', 6, 3, 1, 2026, 'Xbox Digital', 'Xbox Live Key', 4.94, 22100, 1, 1, 1),
  (15, 'Nintendo eShop $35 Gift Card', 'nintendo-eshop-35-us', 'Add $35 directly to your United States Nintendo eShop balance for first-party exclusives, indie releases, and expansion passes.', 'art:nintendo-card', 6, 4, 3, 2026, 'Nintendo Digital', 'Nintendo eShop', 4.96, 17300, 0, 0, 1),
  (16, 'Solstice Horizon: Drift Archipelago', 'solstice-horizon-drift-archipelago', 'Sail a modular sky-skiff between floating island sanctuaries, harvesting storm crystals and restoring ancient wind turbines.', 'art:solstice-horizon', 5, 4, 1, 2026, 'Loom & Compass', 'Nintendo eShop', 4.85, 5320, 0, 1, 1),
  (17, 'Valhalla Steel: Blades of Skald', 'valhalla-steel-blades-of-skald', 'Forge runic weaponry and raid mist-shrouded fjords in a mythic Nordic action RPG with brutal parry-driven combat.', '/src/assets/images/cover_ashen_throne_1798237976733.jpg', 1, 2, 4, 2025, 'Skaldic Works', 'PSN Key', 4.77, 6890, 0, 1, 1),
  (18, 'Quantum Siege: Tactical Breach', 'quantum-siege-tactical-breach', 'Plan synchronized 5v5 counter-infiltration operations with destructible architecture, drone reconnaissance, and ranked seasonal ladders.', 'art:quantum-siege', 2, 1, 1, 2026, 'ZeroFrame Labs', 'Steam Key', 4.74, 8110, 0, 1, 1),
  (19, 'Grand Touring Rally 26', 'grand-touring-rally-26', 'Conquer gravel stages from Finland to Monte Carlo with authentic co-driver pace notes, tire degradation, and full wheel force-feedback.', '/src/assets/images/cover_apex_velocity_1798237977194.jpg', 3, 1, 2, 2026, 'Apex Codemasters', 'Steam Key', 4.82, 4950, 0, 0, 1),
  (20, 'Aethelgard: Guild Architect', 'aethelgard-guild-architect', 'Design thriving medieval trade towns, optimize supply chains, and defend caravan routes in a deeply relaxing city-building simulator.', 'art:aethelgard-guild', 4, 1, 1, 2026, 'Hearthstone Guild', 'Steam Key', 4.88, 5780, 0, 0, 1),
  (21, 'Nebula Drifter: Zero Sector', 'nebula-drifter-zero-sector', 'Pilot agile interceptor craft through asteroid salvage belts in a fast-paced roguelite space shooter with deep ship loadouts.', '/src/assets/images/cover_starfall_vanguard_1798237978035.jpg', 2, 3, 2, 2026, 'Pulsar Interactive', 'Xbox Live Key', 4.80, 4120, 0, 1, 1),
  (22, 'Lanternkeep: Fables of Mist', 'lanternkeep-fables-of-mist', 'Unravel a cozy hand-painted mystery across an autumn coastal village with dynamic weather, alchemy crafting, and heartwarming quests.', '/src/assets/images/cover_verdant_realms_1798237978968.jpg', 5, 4, 4, 2026, 'Pinecone Studio', 'Nintendo eShop', 4.91, 3890, 0, 0, 1);

-- Product Offers (3 distinct sellers per product = 66 multi-seller offers)
INSERT INTO `product_offers` (`product_id`, `seller_id`, `region_id`, `price`, `original_price`, `stock_quantity`, `is_available`) VALUES
  -- Product 1: Cyberpunk 2077
  (1, 1, 1, 19.99, 59.99, 42, 1),
  (1, 2, 1, 21.50, 59.99, 28, 1),
  (1, 3, 1, 23.99, 59.99, 19, 1),
  -- Product 2: Elden Ring
  (2, 6, 1, 34.99, 59.99, 55, 1),
  (2, 1, 1, 36.49, 59.99, 34, 1),
  (2, 4, 1, 38.90, 59.99, 22, 1),
  -- Product 3: Apex Velocity GT
  (3, 2, 2, 27.49, 69.99, 31, 1),
  (3, 6, 2, 29.99, 69.99, 18, 1),
  (3, 5, 2, 31.20, 69.99, 12, 1),
  -- Product 4: Starfall Vanguard
  (4, 4, 1, 24.99, 59.99, 40, 1),
  (4, 1, 1, 26.80, 59.99, 25, 1),
  (4, 3, 1, 28.50, 59.99, 15, 1),
  -- Product 5: Verdant Realms
  (5, 6, 1, 39.99, 59.99, 38, 1),
  (5, 2, 1, 41.90, 59.99, 20, 1),
  (5, 5, 1, 43.50, 59.99, 16, 1),
  -- Product 6: Chrono Odyssey
  (6, 1, 1, 31.99, 69.99, 29, 1),
  (6, 4, 1, 33.49, 69.99, 21, 1),
  (6, 6, 1, 35.00, 69.99, 14, 1),
  -- Product 7: Frost Bastion
  (7, 3, 2, 18.49, 39.99, 44, 1),
  (7, 1, 2, 19.90, 39.99, 27, 1),
  (7, 5, 2, 21.40, 39.99, 19, 1),
  -- Product 8: Baldur's Chronicles
  (8, 6, 1, 42.99, 59.99, 50, 1),
  (8, 2, 1, 44.50, 59.99, 30, 1),
  (8, 4, 1, 46.99, 59.99, 18, 1),
  -- Product 9: Neon Drift Syndicate
  (9, 5, 3, 14.99, 49.99, 36, 1),
  (9, 2, 3, 16.49, 49.99, 24, 1),
  (9, 3, 3, 17.99, 49.99, 11, 1),
  -- Product 10: Iron Sovereign
  (10, 1, 1, 16.99, 49.99, 47, 1),
  (10, 3, 1, 18.25, 49.99, 22, 1),
  (10, 6, 1, 19.80, 49.99, 17, 1),
  -- Product 11: Hollow Lantern
  (11, 4, 2, 12.99, 24.99, 60, 1),
  (11, 6, 2, 13.79, 24.99, 35, 1),
  (11, 1, 2, 14.99, 24.99, 20, 1),
  -- Product 12: Helldrop Protocol
  (12, 2, 1, 25.99, 39.99, 39, 1),
  (12, 6, 1, 27.49, 39.99, 28, 1),
  (12, 4, 1, 29.00, 39.99, 15, 1),
  -- Product 13: PlayStation €50
  (13, 6, 2, 44.99, 50.00, 120, 1),
  (13, 1, 2, 45.89, 50.00, 85, 1),
  (13, 2, 2, 46.50, 50.00, 64, 1),
  -- Product 14: Xbox Game Pass 3M
  (14, 1, 1, 26.99, 44.99, 95, 1),
  (14, 6, 1, 28.49, 44.99, 72, 1),
  (14, 3, 1, 29.99, 44.99, 40, 1),
  -- Product 15: Nintendo eShop $35
  (15, 4, 3, 30.99, 35.00, 80, 1),
  (15, 6, 3, 31.79, 35.00, 52, 1),
  (15, 2, 3, 32.49, 35.00, 33, 1),
  -- Product 16: Solstice Horizon
  (16, 2, 1, 17.49, 34.99, 32, 1),
  (16, 4, 1, 18.99, 34.99, 21, 1),
  (16, 5, 1, 20.50, 34.99, 14, 1),
  -- Product 17: Valhalla Steel
  (17, 3, 4, 21.99, 59.99, 27, 1),
  (17, 1, 4, 23.49, 59.99, 19, 1),
  (17, 6, 4, 25.00, 59.99, 11, 1),
  -- Product 18: Quantum Siege
  (18, 5, 1, 15.99, 39.99, 45, 1),
  (18, 1, 1, 17.29, 39.99, 30, 1),
  (18, 4, 1, 18.90, 39.99, 22, 1),
  -- Product 19: Grand Touring Rally 26
  (19, 6, 2, 32.99, 49.99, 29, 1),
  (19, 2, 2, 34.50, 49.99, 18, 1),
  (19, 3, 2, 36.20, 49.99, 12, 1),
  -- Product 20: Aethelgard
  (20, 4, 1, 19.49, 29.99, 51, 1),
  (20, 1, 1, 20.99, 29.99, 33, 1),
  (20, 5, 1, 22.49, 29.99, 18, 1),
  -- Product 21: Nebula Drifter
  (21, 3, 2, 13.49, 29.99, 43, 1),
  (21, 2, 2, 14.99, 29.99, 26, 1),
  (21, 6, 2, 16.20, 29.99, 19, 1),
  -- Product 22: Lanternkeep
  (22, 6, 4, 21.49, 29.99, 37, 1),
  (22, 4, 4, 22.90, 29.99, 24, 1),
  (22, 1, 4, 24.50, 29.99, 15, 1);

-- Promotional Hero Banners (served dynamically via GET /api/homepage/banner)
INSERT INTO `banners` (`title`, `subtitle`, `image_url`, `cta_label`, `cta_link`, `highlight_text`, `is_active`, `display_order`) VALUES
  ('Winter Vault Deals — Up to 70% Off Instant Keys', 'Compare verified global sellers on Cyberpunk 2077, Elden Ring, Starfall Vanguard, and top console vouchers with instant demo key delivery.', '/src/assets/images/hero_cyber_horizon_1798237975225.jpg', 'Shop Winter Deals', '/store?sort=bestselling', 'Verified Multi-Seller Offers · Instant Delivery', 1, 1),
  ('Next-Gen RPG Essentials', 'Hand-picked dark fantasy and sci-fi epics with lowest-price offer comparison across PC, PlayStation, Xbox, and Switch.', '/src/assets/images/cover_ashen_throne_1798237976733.jpg', 'Explore RPGs', '/store?category=action-rpg', 'Save on Deluxe Editions', 1, 2);

-- Homepage Sections (admin-controllable section visibility & ordering)
INSERT INTO `homepage_sections` (`section_key`, `title`, `subtitle`, `is_enabled`, `display_order`, `max_items`) VALUES
  ('bestsellers', 'Best Sellers', 'Most-purchased digital keys across verified marketplace sellers', 1, 1, 8),
  ('deals', 'Special Deals', 'Deepest live discounts calculated directly from seller offers', 1, 2, 4),
  ('platforms', 'Browse by Platform', 'Jump straight into keys for your preferred gaming ecosystem', 1, 3, 4),
  ('recent', 'Recently Added', 'Freshly listed releases and platform vouchers added to the vault', 1, 4, 4);
