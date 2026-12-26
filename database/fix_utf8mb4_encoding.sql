-- ============================================================================
-- GameVault — Safe, Idempotent UTF-8 (utf8mb4) Mojibake Repair Migration
--
-- Use this script on an EXISTING MySQL 8 database that was seeded before
-- SET NAMES utf8mb4 / mysql-utf8mb4.cnf was configured.
--
-- How it works:
--   - Only updates rows containing exact double-encoded UTF-8-as-latin1 byte
--     sequences (e.g., "â€”" for "—", "Â·" for "·", "â‚¬" for "€").
--   - Preserves all existing users, orders, keys, products, and clean UTF-8 data.
--   - Safe to run multiple times (subsequent runs match 0 rows).
--
-- Docker usage (without wiping existing data):
--   docker compose exec -T mysql mysql --default-character-set=utf8mb4 \
--     -u root -p gamevault < database/fix_utf8mb4_encoding.sql
-- ============================================================================

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `gamevault`;

-- Helper condition matches exact double-encoded UTF-8 sequences stored via latin1:
--   UNHEX('C3A2E282AC')       -> "â€"  (start of double-encoded —, –, “, ”, ’, …)
--   UNHEX('C382C2B7')         -> "Â·"  (double-encoded middle dot ·)
--   UNHEX('C3A2E2809AC2AC')   -> "â‚¬" (double-encoded euro sign €)

START TRANSACTION;

-- 1. Banners
UPDATE `banners`
SET `title` = CONVERT(CAST(CONVERT(`title` USING latin1) AS BINARY) USING utf8mb4)
WHERE BINARY `title` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
   OR BINARY `title` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
   OR BINARY `title` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%');

UPDATE `banners`
SET `subtitle` = CONVERT(CAST(CONVERT(`subtitle` USING latin1) AS BINARY) USING utf8mb4)
WHERE BINARY `subtitle` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
   OR BINARY `subtitle` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
   OR BINARY `subtitle` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%');

UPDATE `banners`
SET `highlight_text` = CONVERT(CAST(CONVERT(`highlight_text` USING latin1) AS BINARY) USING utf8mb4)
WHERE `highlight_text` IS NOT NULL
  AND (
    BINARY `highlight_text` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
    OR BINARY `highlight_text` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
    OR BINARY `highlight_text` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%')
  );

-- 2. Products
UPDATE `products`
SET `title` = CONVERT(CAST(CONVERT(`title` USING latin1) AS BINARY) USING utf8mb4)
WHERE BINARY `title` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
   OR BINARY `title` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
   OR BINARY `title` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%');

UPDATE `products`
SET `description` = CONVERT(CAST(CONVERT(`description` USING latin1) AS BINARY) USING utf8mb4)
WHERE BINARY `description` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
   OR BINARY `description` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
   OR BINARY `description` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%');

-- 3. Order items snapshots (in case orders were placed while product titles were double-encoded)
UPDATE `order_items`
SET `product_title` = CONVERT(CAST(CONVERT(`product_title` USING latin1) AS BINARY) USING utf8mb4)
WHERE BINARY `product_title` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
   OR BINARY `product_title` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
   OR BINARY `product_title` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%');

-- 4. Homepage sections & categories
UPDATE `homepage_sections`
SET `title` = CONVERT(CAST(CONVERT(`title` USING latin1) AS BINARY) USING utf8mb4)
WHERE BINARY `title` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
   OR BINARY `title` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
   OR BINARY `title` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%');

UPDATE `homepage_sections`
SET `subtitle` = CONVERT(CAST(CONVERT(`subtitle` USING latin1) AS BINARY) USING utf8mb4)
WHERE `subtitle` IS NOT NULL
  AND (
    BINARY `subtitle` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
    OR BINARY `subtitle` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
    OR BINARY `subtitle` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%')
  );

UPDATE `categories`
SET `name` = CONVERT(CAST(CONVERT(`name` USING latin1) AS BINARY) USING utf8mb4)
WHERE BINARY `name` LIKE CONCAT('%', UNHEX('C3A2E282AC'), '%')
   OR BINARY `name` LIKE CONCAT('%', UNHEX('C382C2B7'), '%')
   OR BINARY `name` LIKE CONCAT('%', UNHEX('C3A2E2809AC2AC'), '%');

COMMIT;

-- Verification output
SELECT `id`, `title`, `highlight_text` FROM `banners` ORDER BY `display_order` ASC;
SELECT `id`, `title` FROM `products` WHERE `id` IN (13, 14) ORDER BY `id` ASC;
