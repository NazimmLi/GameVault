<?php
declare(strict_types=1);

namespace GameVault\Controllers;

use GameVault\Config\Database;
use GameVault\Models\ProductModel;
use GameVault\Services\SearchService;
use GameVault\Utils\Response;
use PDO;

final class ProductController
{
    public static function index(): never
    {
        $pdo = Database::connection();
        $result = ProductModel::listFiltered($pdo, $_GET);
        Response::ok($result['items'], 200, ['pagination' => $result['pagination']]);
    }

    public static function show(int $id): never
    {
        $pdo = Database::connection();
        $product = ProductModel::findById($pdo, $id);
        if ($product === null) {
            Response::error('Product not found.', 404);
        }
        $product['offers'] = ProductModel::getOffers($pdo, $id);
        Response::ok($product);
    }

    public static function offers(int $id): never
    {
        $pdo = Database::connection();
        $product = ProductModel::findById($pdo, $id);
        if ($product === null) {
            Response::error('Product not found.', 404);
        }
        Response::ok(ProductModel::getOffers($pdo, $id));
    }

    public static function search(): never
    {
        $q = trim((string) ($_GET['q'] ?? ''));
        $limit = max(1, min(40, (int) ($_GET['limit'] ?? 12)));
        $pdo = Database::connection();
        $results = SearchService::search($pdo, $q, $limit);
        Response::ok($results, 200, ['query' => $q, 'count' => count($results)]);
    }

    public static function filters(): never
    {
        $pdo = Database::connection();
        $platforms = $pdo->query(
            'SELECT pl.id, pl.name, pl.slug, pl.accent_color, COUNT(p.id) AS product_count
             FROM platforms pl
             LEFT JOIN products p ON p.platform_id = pl.id AND p.is_active = 1
             GROUP BY pl.id
             ORDER BY pl.id ASC'
        )->fetchAll(PDO::FETCH_ASSOC);

        $regions = $pdo->query(
            'SELECT r.id, r.name, r.code, COUNT(p.id) AS product_count
             FROM regions r
             LEFT JOIN products p ON p.region_id = r.id AND p.is_active = 1
             GROUP BY r.id
             ORDER BY r.id ASC'
        )->fetchAll(PDO::FETCH_ASSOC);

        $categories = $pdo->query(
            'SELECT c.id, c.name, c.slug, COUNT(p.id) AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
             GROUP BY c.id
             ORDER BY c.name ASC'
        )->fetchAll(PDO::FETCH_ASSOC);

        $bounds = $pdo->query(
            'SELECT MIN(price) AS min_price, MAX(price) AS max_price
             FROM product_offers WHERE is_available = 1 AND stock_quantity > 0'
        )->fetch(PDO::FETCH_ASSOC);

        $castFilter = static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['product_count'] = (int) $row['product_count'];
            return $row;
        };

        Response::ok([
            'platforms' => array_map($castFilter, $platforms),
            'regions' => array_map($castFilter, $regions),
            'categories' => array_map($castFilter, $categories),
            'price_range' => [
                'min' => (float) ($bounds['min_price'] ?? 0),
                'max' => (float) ($bounds['max_price'] ?? 100),
            ],
        ]);
    }
}
