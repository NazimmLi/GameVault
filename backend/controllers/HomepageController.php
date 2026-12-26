<?php
declare(strict_types=1);

namespace GameVault\Controllers;

use GameVault\Config\Database;
use GameVault\Models\ProductModel;
use GameVault\Utils\Response;
use PDO;

final class HomepageController
{
    public static function banner(): never
    {
        $pdo = Database::connection();
        $stmt = $pdo->query(
            'SELECT id, title, subtitle, image_url, cta_label, cta_link, highlight_text, display_order
             FROM banners
             WHERE is_active = 1
             ORDER BY display_order ASC, id ASC'
        );
        $banners = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['display_order'] = (int) $row['display_order'];
            return $row;
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
        Response::ok([
            'primary' => $banners[0] ?? null,
            'banners' => $banners,
        ]);
    }

    public static function sections(): never
    {
        $pdo = Database::connection();
        $stmt = $pdo->query(
            'SELECT id, section_key, title, subtitle, is_enabled, display_order, max_items
             FROM homepage_sections
             WHERE is_enabled = 1
             ORDER BY display_order ASC'
        );
        $sections = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['is_enabled'] = (bool) $row['is_enabled'];
            $row['display_order'] = (int) $row['display_order'];
            $row['max_items'] = (int) $row['max_items'];
            return $row;
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($sections);
    }

    public static function bestsellers(): never
    {
        $pdo = Database::connection();
        $limit = self::getSectionLimit($pdo, 'bestsellers', 8);
        $sql = ProductModel::BASE_SELECT . '
                WHERE p.is_active = 1 AND p.is_bestseller = 1
                GROUP BY p.id
                ORDER BY p.sales_count DESC
                LIMIT ' . $limit;

        $rows = array_map([ProductModel::class, 'hydrateRow'], $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($rows);
    }

    public static function deals(): never
{
    $pdo = Database::connection();
    $limit = self::getSectionLimit($pdo, 'deals', 4);

    $sql = ProductModel::BASE_SELECT . '
            WHERE p.is_active = 1 AND p.is_special_deal = 1
            GROUP BY p.id
            HAVING lowest_price IS NOT NULL
            ORDER BY (
                (
                    MAX(CASE WHEN o.is_available = 1 AND o.stock_quantity > 0
                        THEN o.original_price END)
                    -
                    MIN(CASE WHEN o.is_available = 1 AND o.stock_quantity > 0
                        THEN o.price END)
                )
                /
                NULLIF(
                    MAX(CASE WHEN o.is_available = 1 AND o.stock_quantity > 0
                        THEN o.original_price END),
                    0
                )
            ) DESC
            LIMIT ' . $limit;

    $rows = array_map(
        [ProductModel::class, 'hydrateRow'],
        $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC)
    );

    Response::ok($rows);
}

    public static function recent(): never
    {
        $pdo = Database::connection();
        $limit = self::getSectionLimit($pdo, 'recent', 4);
        $sql = ProductModel::BASE_SELECT . '
                WHERE p.is_active = 1
                GROUP BY p.id
                ORDER BY p.created_at DESC, p.id DESC
                LIMIT ' . $limit;

        $rows = array_map([ProductModel::class, 'hydrateRow'], $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($rows);
    }

    private static function getSectionLimit(PDO $pdo, string $key, int $fallback): int
    {
        $stmt = $pdo->prepare('SELECT max_items FROM homepage_sections WHERE section_key = :key LIMIT 1');
        $stmt->execute([':key' => $key]);
        $val = $stmt->fetchColumn();
        return $val ? max(1, min(16, (int) $val)) : $fallback;
    }
}
