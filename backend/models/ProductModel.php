<?php
declare(strict_types=1);

namespace GameVault\Models;

use PDO;

final class ProductModel
{
    public const BASE_SELECT = '
        SELECT
            p.id, p.title, p.slug, p.description, p.image_url,
            p.release_year, p.publisher, p.drm_launcher,
            p.rating, p.sales_count, p.is_bestseller, p.is_special_deal, p.is_active,
            p.created_at,
            c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
            pl.id AS platform_id, pl.name AS platform_name, pl.slug AS platform_slug, pl.accent_color AS platform_color,
            r.id AS region_id, r.name AS region_name, r.code AS region_code,
            o.lowest_price AS lowest_price,
            o.original_price AS original_price,
            COALESCE(o.offer_count, 0) AS offer_count,
            COALESCE(o.total_stock, 0) AS total_stock
        FROM products p
        INNER JOIN categories c ON c.id = p.category_id
        INNER JOIN platforms pl ON pl.id = p.platform_id
        INNER JOIN regions r ON r.id = p.region_id
                LEFT JOIN (
            SELECT
                product_id,
                MIN(CASE WHEN is_available = 1 AND stock_quantity > 0 THEN price END) AS lowest_price,
                MAX(CASE WHEN is_available = 1 AND stock_quantity > 0 THEN original_price END) AS original_price,
                SUM(CASE WHEN is_available = 1 AND stock_quantity > 0 THEN 1 ELSE 0 END) AS offer_count,
                SUM(CASE WHEN is_available = 1 THEN stock_quantity ELSE 0 END) AS total_stock
            FROM product_offers
            GROUP BY product_id
        ) o ON o.product_id = p.id
    ';

    public static function hydrateRow(array $row): array
    {
        $lowest = $row['lowest_price'] !== null ? (float) $row['lowest_price'] : null;
        $original = $row['original_price'] !== null ? (float) $row['original_price'] : $lowest;
        $discount = ($lowest !== null && $original !== null && $original > $lowest)
            ? (int) round((($original - $lowest) / $original) * 100)
            : 0;

        return [
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'slug' => (string) $row['slug'],
            'description' => (string) $row['description'],
            'image_url' => (string) $row['image_url'],
            'release_year' => (int) $row['release_year'],
            'publisher' => (string) $row['publisher'],
            'drm_launcher' => (string) $row['drm_launcher'],
            'rating' => (float) $row['rating'],
            'sales_count' => (int) $row['sales_count'],
            'is_bestseller' => (bool) $row['is_bestseller'],
            'is_special_deal' => (bool) $row['is_special_deal'],
            'is_active' => (bool) $row['is_active'],
            'created_at' => (string) $row['created_at'],
            'category_id' => (int) $row['category_id'],
            'category_name' => (string) $row['category_name'],
            'category_slug' => (string) $row['category_slug'],
            'platform_id' => (int) $row['platform_id'],
            'platform_name' => (string) $row['platform_name'],
            'platform_slug' => (string) $row['platform_slug'],
            'platform_color' => (string) $row['platform_color'],
            'region_id' => (int) $row['region_id'],
            'region_name' => (string) $row['region_name'],
            'region_code' => (string) $row['region_code'],
            'lowest_price' => $lowest ?? 0.0,
            'original_price' => $original ?? 0.0,
            'discount_percent' => $discount,
            'offer_count' => (int) ($row['offer_count'] ?? 0),
            'in_stock' => ((int) ($row['total_stock'] ?? 0)) > 0,
        ];
    }

    public static function listAllForAdmin(PDO $pdo): array
    {
        $sql = self::BASE_SELECT . ' ORDER BY p.id DESC';
        return array_map([self::class, 'hydrateRow'], $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC));
    }

    public static function listFiltered(PDO $pdo, array $query): array
    {
        $where = ['p.is_active = 1'];
        $params = [];

        if (!empty($query['platform'])) {
            $where[] = 'pl.slug = :platform';
            $params[':platform'] = (string) $query['platform'];
        }
        if (!empty($query['region'])) {
            $where[] = 'UPPER(r.code) = UPPER(:region)';
            $params[':region'] = (string) $query['region'];
        }
        if (!empty($query['category'])) {
            $where[] = 'c.slug = :category';
            $params[':category'] = (string) $query['category'];
        }
        if (!empty($query['q'])) {
            $qLike = '%' . mb_strtolower(trim((string) $query['q'])) . '%';
            $where[] = '(LOWER(p.title) LIKE :q_title OR LOWER(p.publisher) LIKE :q_pub)';
            $params[':q_title'] = $qLike;
            $params[':q_pub'] = $qLike;
        }
        if (($query['available'] ?? '') === 'true' || ($query['available'] ?? '') === '1') {
            $where[] = 'o.offer_count > 0';
        }
        if (isset($query['min_price']) && $query['min_price'] !== '' && is_numeric($query['min_price'])) {
            $where[] = 'o.lowest_price >= :min_price';
            $params[':min_price'] = (float) $query['min_price'];
        }
        if (isset($query['max_price']) && $query['max_price'] !== '' && is_numeric($query['max_price'])) {
            $where[] = 'o.lowest_price <= :max_price';
            $params[':max_price'] = (float) $query['max_price'];
        }

        // Strict allowlist for ORDER BY to prevent SQL injection
        $orderMap = [
            'price_asc' => 'lowest_price ASC, p.id ASC',
            'price_desc' => 'lowest_price DESC, p.id ASC',
            'bestselling' => 'p.sales_count DESC, p.id ASC',
            'rating' => 'p.rating DESC, p.sales_count DESC',
            'newest' => 'p.created_at DESC, p.id DESC',
        ];
        $sortKey = (string) ($query['sort'] ?? 'bestselling');
        $orderBy = $orderMap[$sortKey] ?? $orderMap['bestselling'];

        $page = max(1, (int) ($query['page'] ?? 1));
        $limit = max(1, min(48, (int) ($query['limit'] ?? 12)));
        $offset = ($page - 1) * $limit;

        $whereSql = 'WHERE ' . implode(' AND ', $where);
        $baseSql = self::BASE_SELECT . " {$whereSql}";

        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM ({$baseSql}) AS filtered");
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $dataSql = "{$baseSql} ORDER BY {$orderBy} LIMIT {$limit} OFFSET {$offset}";
        $stmt = $pdo->prepare($dataSql);
        $stmt->execute($params);
        $rows = array_map([self::class, 'hydrateRow'], $stmt->fetchAll(PDO::FETCH_ASSOC));

        return [
            'items' => $rows,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'total_pages' => max(1, (int) ceil($total / $limit)),
            ],
        ];
    }

    public static function findById(PDO $pdo, int $id): ?array
    {
        $sql = self::BASE_SELECT . ' WHERE p.id = :id LIMIT 1';
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $row ? self::hydrateRow($row) : null;
    }

    public static function getOffers(PDO $pdo, int $productId): array
    {
        $sql = 'SELECT
                    o.id, o.product_id, o.seller_id, o.region_id,
                    o.price, o.original_price, o.stock_quantity, o.is_available,
                    s.name AS seller_name, s.slug AS seller_slug,
                    s.rating AS seller_rating, s.completed_sales AS seller_sales,
                    s.verified AS seller_verified, s.response_time,
                    r.name AS region_name, r.code AS region_code
                FROM product_offers o
                INNER JOIN sellers s ON s.id = o.seller_id
                INNER JOIN regions r ON r.id = o.region_id
                WHERE o.product_id = :product_id
                ORDER BY o.is_available DESC, o.price ASC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':product_id' => $productId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(static function (array $row): array {
            $price = (float) $row['price'];
            $orig = (float) $row['original_price'];
            return [
                'id' => (int) $row['id'],
                'product_id' => (int) $row['product_id'],
                'seller_id' => (int) $row['seller_id'],
                'seller_name' => (string) $row['seller_name'],
                'seller_slug' => (string) $row['seller_slug'],
                'seller_rating' => (float) $row['seller_rating'],
                'seller_sales' => (int) $row['seller_sales'],
                'seller_verified' => (bool) $row['seller_verified'],
                'response_time' => (string) $row['response_time'],
                'region_id' => (int) $row['region_id'],
                'region_name' => (string) $row['region_name'],
                'region_code' => (string) $row['region_code'],
                'price' => $price,
                'original_price' => $orig,
                'discount_percent' => $orig > $price ? (int) round((($orig - $price) / $orig) * 100) : 0,
                'stock_quantity' => (int) $row['stock_quantity'],
                'is_available' => (bool) $row['is_available'] && ((int) $row['stock_quantity'] > 0),
            ];
        }, $rows);
    }
}
