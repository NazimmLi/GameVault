<?php
declare(strict_types=1);

namespace GameVault\Controllers;

use GameVault\Config\Database;
use GameVault\Config\Env;
use GameVault\Middleware\AuthMiddleware;
use GameVault\Models\ProductModel;
use GameVault\Utils\Response;
use GameVault\Utils\Validator;
use PDO;
use PDOException;

final class AdminController
{
    public static function overview(): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();

        Response::ok([
            'total_products' => (int) $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn(),
            'total_sellers' => (int) $pdo->query('SELECT COUNT(*) FROM sellers')->fetchColumn(),
            'total_offers' => (int) $pdo->query('SELECT COUNT(*) FROM product_offers')->fetchColumn(),
            'total_users' => (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
            'total_orders' => (int) $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
            'total_revenue' => round((float) $pdo->query("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status = 'paid'")->fetchColumn(), 2),
        ]);
    }

    // --- PRODUCTS CRUD ---
    public static function listProducts(): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();
        Response::ok(ProductModel::listAllForAdmin($pdo));
    }

    public static function createProduct(): never
    {
        AuthMiddleware::requireAdmin();
        $b = Response::readJsonBody();

        $title = Validator::cleanString($b['title'] ?? '', 180);
        $description = Validator::cleanString($b['description'] ?? '', 4000);
        $imageUrl = Validator::cleanString($b['image_url'] ?? 'art:frost-bastion', 500);
        if (mb_strlen($title) < 2 || mb_strlen($description) < 10) {
            Response::error('Product title and description (10+ chars) are required.', 422);
        }
        if (!Validator::isSafeImageUrl($imageUrl)) {
            Response::error('Invalid or unsafe image URL.', 422);
        }

        $pdo = Database::connection();
        $slug = Validator::slugify($title) . '-' . substr(bin2hex(random_bytes(2)), 0, 4);

        $stmt = $pdo->prepare(
            'INSERT INTO products
                (title, slug, description, image_url, category_id, platform_id, region_id, release_year, publisher, drm_launcher, rating, is_bestseller, is_special_deal, is_active)
             VALUES
                (:title, :slug, :desc, :img, :cid, :plid, :rid, :year, :pub, :drm, :rating, :best, :deal, :active)'
        );
        $stmt->execute([
            ':title' => $title,
            ':slug' => $slug,
            ':desc' => $description,
            ':img' => $imageUrl,
            ':cid' => (int) ($b['category_id'] ?? 1),
            ':plid' => (int) ($b['platform_id'] ?? 1),
            ':rid' => (int) ($b['region_id'] ?? 1),
            ':year' => (int) ($b['release_year'] ?? 2026),
            ':pub' => Validator::cleanString($b['publisher'] ?? 'Independent Studio', 120),
            ':drm' => Validator::cleanString($b['drm_launcher'] ?? 'Steam Key', 80),
            ':rating' => max(1.0, min(5.0, (float) ($b['rating'] ?? 4.7))),
            ':best' => !empty($b['is_bestseller']) ? 1 : 0,
            ':deal' => !empty($b['is_special_deal']) ? 1 : 0,
            ':active' => isset($b['is_active']) ? (!empty($b['is_active']) ? 1 : 0) : 1,
        ]);

        $id = (int) $pdo->lastInsertId();
        Response::ok(ProductModel::findById($pdo, $id), 201);
    }

    public static function updateProduct(int $id): never
    {
        AuthMiddleware::requireAdmin();
        $b = Response::readJsonBody();
        $pdo = Database::connection();

        $title = Validator::cleanString($b['title'] ?? '', 180);
        $description = Validator::cleanString($b['description'] ?? '', 4000);
        if (mb_strlen($title) < 2 || mb_strlen($description) < 10) {
            Response::error('Product title and description (10+ chars) are required.', 422);
        }

        $imageUrl = Validator::cleanString($b['image_url'] ?? '', 500);
        if ($imageUrl !== '' && !Validator::isSafeImageUrl($imageUrl)) {
            Response::error('Invalid or unsafe image URL.', 422);
        }

        $stmt = $pdo->prepare(
            'UPDATE products SET
                title = :title,
                description = :desc,
                image_url = :img,
                category_id = :cid,
                platform_id = :plid,
                region_id = :rid,
                release_year = :year,
                publisher = :pub,
                drm_launcher = :drm,
                is_bestseller = :best,
                is_special_deal = :deal,
                is_active = :active
             WHERE id = :id'
        );
        $stmt->execute([
            ':id' => $id,
            ':title' => $title,
            ':desc' => $description,
            ':img' => $imageUrl !== '' ? $imageUrl : 'art:frost-bastion',
            ':cid' => (int) ($b['category_id'] ?? 1),
            ':plid' => (int) ($b['platform_id'] ?? 1),
            ':rid' => (int) ($b['region_id'] ?? 1),
            ':year' => (int) ($b['release_year'] ?? 2026),
            ':pub' => Validator::cleanString($b['publisher'] ?? 'Independent Studio', 120),
            ':drm' => Validator::cleanString($b['drm_launcher'] ?? 'Steam Key', 80),
            ':best' => !empty($b['is_bestseller']) ? 1 : 0,
            ':deal' => !empty($b['is_special_deal']) ? 1 : 0,
            ':active' => !empty($b['is_active']) ? 1 : 0,
        ]);

        $updated = ProductModel::findById($pdo, $id);
        if ($updated === null) {
            Response::error('Product not found.', 404);
        }

        Response::ok($updated);
    }

    public static function deleteProduct(int $id): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();
        try {
            $stmt = $pdo->prepare('DELETE FROM products WHERE id = :id');
            $stmt->execute([':id' => $id]);
            Response::ok(['deleted' => true, 'id' => $id]);
        } catch (PDOException $e) {
            Response::error(
                'Cannot delete a product that is referenced by existing order receipts. Set it to inactive instead.',
                409
            );
        }
    }

    public static function uploadImage(): never
    {
        AuthMiddleware::requireAdmin();
        $maxBytes = (int) Env::get('UPLOAD_MAX_BYTES', '2097152');
        $extMap = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];

        $uploadDir = dirname(__DIR__) . '/public/uploads';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
        $resolvedDir = realpath($uploadDir);
        if ($resolvedDir === false) {
            Response::error('Upload directory is not writable.', 500);
        }

        // Path A: Multipart form-data upload ($_FILES['image'])
        if (!empty($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            if ((int) $_FILES['image']['size'] > $maxBytes) {
                Response::error('Image exceeds maximum size limit (2 MB).', 413);
            }
            $finfo = new \finfo(FILEINFO_MIME_TYPE);
            $mime = (string) $finfo->file($_FILES['image']['tmp_name']);
            if (!isset($extMap[$mime])) {
                Response::error('Only JPEG, PNG, and WebP images are permitted.', 415);
            }
            $fileName = 'cover_' . bin2hex(random_bytes(8)) . '.' . $extMap[$mime];
            $target = $resolvedDir . DIRECTORY_SEPARATOR . $fileName;
            if (!move_uploaded_file($_FILES['image']['tmp_name'], $target)) {
                Response::error('Failed to store uploaded file.', 500);
            }
            Response::ok(['image_url' => '/uploads/' . $fileName], 201);
        }

        // Path B: JSON base64 data URL payload ({ "image_base64": "data:image/...;base64,..." })
        $body = Response::readJsonBody();
        $dataUrl = (string) ($body['image_base64'] ?? '');
        if (!preg_match('/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+\/=]+)$/', $dataUrl, $matches)) {
            Response::error('Only JPEG, PNG, and WebP images are permitted.', 415);
        }

        $binary = base64_decode($matches[2], true);
        if ($binary === false || $binary === '') {
            Response::error('Invalid base64 image payload.', 422);
        }
        if (strlen($binary) > $maxBytes) {
            Response::error('Image exceeds maximum size limit (2 MB).', 413);
        }

        // Verify actual magic bytes using finfo
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $detectedMime = (string) $finfo->buffer($binary);
        if (!isset($extMap[$detectedMime])) {
            Response::error('Uploaded bytes do not match an allowed image format (JPEG, PNG, WebP).', 415);
        }

        $fileName = 'cover_' . bin2hex(random_bytes(8)) . '.' . $extMap[$detectedMime];
        $target = $resolvedDir . DIRECTORY_SEPARATOR . $fileName;
        if (file_put_contents($target, $binary) === false) {
            Response::error('Failed to write uploaded image.', 500);
        }

        Response::ok(['image_url' => '/uploads/' . $fileName], 201);
    }

    // --- SELLERS & OFFERS ---
    public static function listSellers(): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();
        $rows = array_map(static function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'name' => (string) $row['name'],
                'slug' => (string) $row['slug'],
                'rating' => (float) $row['rating'],
                'completed_sales' => (int) $row['completed_sales'],
                'verified' => (bool) $row['verified'],
                'response_time' => (string) $row['response_time'],
            ];
        }, $pdo->query('SELECT * FROM sellers ORDER BY id DESC')->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($rows);
    }

    public static function createSeller(): never
    {
        AuthMiddleware::requireAdmin();
        $b = Response::readJsonBody();
        $name = Validator::cleanString($b['name'] ?? '', 120);
        if (mb_strlen($name) < 2) {
            Response::error('Seller name is required.', 422);
        }

        $pdo = Database::connection();
        $slug = Validator::slugify($name) . '-' . substr(bin2hex(random_bytes(2)), 0, 4);
        $stmt = $pdo->prepare(
            'INSERT INTO sellers (name, slug, rating, completed_sales, verified, response_time)
             VALUES (:name, :slug, :rating, :sales, :verified, :resp)'
        );
        $stmt->execute([
            ':name' => $name,
            ':slug' => $slug,
            ':rating' => max(1.0, min(5.0, (float) ($b['rating'] ?? 4.85))),
            ':sales' => max(0, (int) ($b['completed_sales'] ?? 0)),
            ':verified' => isset($b['verified']) ? (!empty($b['verified']) ? 1 : 0) : 1,
            ':resp' => Validator::cleanString($b['response_time'] ?? 'Instant delivery', 40),
        ]);
        Response::ok(['id' => (int) $pdo->lastInsertId(), 'name' => $name], 201);
    }

    public static function updateSeller(int $id): never
    {
        AuthMiddleware::requireAdmin();
        $b = Response::readJsonBody();
        $name = Validator::cleanString($b['name'] ?? '', 120);
        if (mb_strlen($name) < 2) {
            Response::error('Seller name must be at least 2 characters.', 422);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'UPDATE sellers SET name = :name, rating = :rating, verified = :verified, response_time = :resp WHERE id = :id'
        );
        $stmt->execute([
            ':id' => $id,
            ':name' => $name,
            ':rating' => max(1.0, min(5.0, (float) ($b['rating'] ?? 4.85))),
            ':verified' => !empty($b['verified']) ? 1 : 0,
            ':resp' => Validator::cleanString($b['response_time'] ?? 'Instant delivery', 40),
        ]);
        Response::ok(['updated' => true, 'id' => $id]);
    }

    public static function listOffers(): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();
        $sql = 'SELECT o.*, p.title AS product_title, s.name AS seller_name, r.name AS region_name
                FROM product_offers o
                INNER JOIN products p ON p.id = o.product_id
                INNER JOIN sellers s ON s.id = o.seller_id
                INNER JOIN regions r ON r.id = o.region_id
                ORDER BY o.id DESC';
        $rows = array_map(static function (array $row): array {
            $price = (float) $row['price'];
            $orig = (float) $row['original_price'];
            return [
                'id' => (int) $row['id'],
                'product_id' => (int) $row['product_id'],
                'product_title' => (string) $row['product_title'],
                'seller_id' => (int) $row['seller_id'],
                'seller_name' => (string) $row['seller_name'],
                'region_id' => (int) $row['region_id'],
                'region_name' => (string) $row['region_name'],
                'price' => $price,
                'original_price' => $orig,
                'discount_percent' => $orig > $price ? (int) round((($orig - $price) / $orig) * 100) : 0,
                'stock_quantity' => (int) $row['stock_quantity'],
                'is_available' => (bool) $row['is_available'],
            ];
        }, $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($rows);
    }

    public static function createOffer(): never
    {
        AuthMiddleware::requireAdmin();
        $b = Response::readJsonBody();
        $price = (float) ($b['price'] ?? 0);
        $orig = max($price, (float) ($b['original_price'] ?? $price));
        if ($price <= 0) {
            Response::error('Offer price must be greater than zero.', 422);
        }

        $pdo = Database::connection();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO product_offers (product_id, seller_id, region_id, price, original_price, stock_quantity, is_available)
                 VALUES (:pid, :sid, :rid, :price, :orig, :stock, :avail)'
            );
            $stmt->execute([
                ':pid' => (int) ($b['product_id'] ?? 0),
                ':sid' => (int) ($b['seller_id'] ?? 0),
                ':rid' => (int) ($b['region_id'] ?? 1),
                ':price' => $price,
                ':orig' => $orig,
                ':stock' => max(0, (int) ($b['stock_quantity'] ?? 20)),
                ':avail' => isset($b['is_available']) ? (!empty($b['is_available']) ? 1 : 0) : 1,
            ]);
            Response::ok(['id' => (int) $pdo->lastInsertId()], 201);
        } catch (PDOException $e) {
            Response::error('An offer for this product, seller, and region combination already exists.', 409);
        }
    }

    public static function updateOffer(int $id): never
    {
        AuthMiddleware::requireAdmin();
        $b = Response::readJsonBody();
        $price = max(0.01, (float) ($b['price'] ?? 1));
        $orig = max($price, (float) ($b['original_price'] ?? $price));
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'UPDATE product_offers SET price = :price, original_price = :orig, stock_quantity = :stock, is_available = :avail WHERE id = :id'
        );
        $stmt->execute([
            ':id' => $id,
            ':price' => $price,
            ':orig' => $orig,
            ':stock' => max(0, (int) ($b['stock_quantity'] ?? 0)),
            ':avail' => !empty($b['is_available']) ? 1 : 0,
        ]);
        Response::ok(['updated' => true, 'id' => $id]);
    }

    public static function deleteOffer(int $id): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();
        $stmt = $pdo->prepare('DELETE FROM product_offers WHERE id = :id');
        $stmt->execute([':id' => $id]);
        Response::ok(['deleted' => true, 'id' => $id]);
    }

    // --- ORDERS & USERS ---
    public static function listOrders(): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();
        $sql = 'SELECT o.*, u.full_name AS account_name, p.payment_method, p.transaction_ref, p.status AS payment_status
                FROM orders o
                INNER JOIN users u ON u.id = o.user_id
                LEFT JOIN payments p ON p.order_id = o.id
                ORDER BY o.created_at DESC, o.id DESC';
        $rows = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['user_id'] = (int) $row['user_id'];
            $row['subtotal'] = (float) $row['subtotal'];
            $row['service_fee'] = (float) $row['service_fee'];
            $row['total_amount'] = (float) $row['total_amount'];
            return $row;
        }, $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($rows);
    }

    public static function listUsers(): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();
        $sql = "SELECT u.id, u.full_name, u.email, u.role, u.avatar_initials, u.created_at,
                       COUNT(DISTINCT o.id) AS order_count,
                       COALESCE(SUM(CASE WHEN o.status = 'paid' THEN o.total_amount ELSE 0 END), 0) AS lifetime_spend
                FROM users u
                LEFT JOIN orders o ON o.user_id = u.id
                GROUP BY u.id
                ORDER BY u.created_at DESC";
        $rows = array_map(static function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'full_name' => (string) $row['full_name'],
                'email' => (string) $row['email'],
                'role' => (string) $row['role'],
                'avatar_initials' => (string) ($row['avatar_initials'] ?? ''),
                'created_at' => (string) $row['created_at'],
                'order_count' => (int) $row['order_count'],
                'lifetime_spend' => round((float) $row['lifetime_spend'], 2),
            ];
        }, $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($rows);
    }

    // --- HOMEPAGE BANNERS & SECTIONS ---
    public static function listHomepageConfig(): never
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::connection();
        $banners = array_map(static function (array $b): array {
            $b['id'] = (int) $b['id'];
            $b['is_active'] = (bool) $b['is_active'];
            $b['display_order'] = (int) $b['display_order'];
            return $b;
        }, $pdo->query('SELECT * FROM banners ORDER BY display_order ASC')->fetchAll(PDO::FETCH_ASSOC));

        $sections = array_map(static function (array $s): array {
            $s['id'] = (int) $s['id'];
            $s['is_enabled'] = (bool) $s['is_enabled'];
            $s['display_order'] = (int) $s['display_order'];
            $s['max_items'] = (int) $s['max_items'];
            return $s;
        }, $pdo->query('SELECT * FROM homepage_sections ORDER BY display_order ASC')->fetchAll(PDO::FETCH_ASSOC));

        Response::ok([
            'banners' => $banners,
            'sections' => $sections,
        ]);
    }

    public static function updateBanner(int $id): never
    {
        AuthMiddleware::requireAdmin();
        $b = Response::readJsonBody();
        $imageUrl = Validator::cleanString($b['image_url'] ?? '', 500);
        if ($imageUrl !== '' && !Validator::isSafeImageUrl($imageUrl)) {
            Response::error('Invalid banner image URL.', 422);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'UPDATE banners SET title = :title, subtitle = :sub, image_url = :img, cta_label = :cta, cta_link = :link, highlight_text = :hl, is_active = :active
             WHERE id = :id'
        );
        $stmt->execute([
            ':id' => $id,
            ':title' => Validator::cleanString($b['title'] ?? '', 180),
            ':sub' => Validator::cleanString($b['subtitle'] ?? '', 320),
            ':img' => $imageUrl,
            ':cta' => Validator::cleanString($b['cta_label'] ?? 'Explore Deals', 60),
            ':link' => Validator::cleanString($b['cta_link'] ?? '/store', 255),
            ':hl' => Validator::cleanString($b['highlight_text'] ?? '', 80),
            ':active' => !empty($b['is_active']) ? 1 : 0,
        ]);
        Response::ok(['updated' => true, 'id' => $id]);
    }

    public static function updateSection(int $id): never
    {
        AuthMiddleware::requireAdmin();
        $b = Response::readJsonBody();
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'UPDATE homepage_sections SET title = :title, subtitle = :sub, is_enabled = :enabled, max_items = :max, display_order = :ord WHERE id = :id'
        );
        $stmt->execute([
            ':id' => $id,
            ':title' => Validator::cleanString($b['title'] ?? '', 120),
            ':sub' => Validator::cleanString($b['subtitle'] ?? '', 255),
            ':enabled' => !empty($b['is_enabled']) ? 1 : 0,
            ':max' => max(1, min(16, (int) ($b['max_items'] ?? 8))),
            ':ord' => (int) ($b['display_order'] ?? 1),
        ]);
        Response::ok(['updated' => true, 'id' => $id]);
    }
}
