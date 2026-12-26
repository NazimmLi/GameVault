<?php
declare(strict_types=1);

namespace GameVault\Controllers;

use GameVault\Config\Database;
use GameVault\Middleware\AuthMiddleware;
use GameVault\Utils\Response;
use PDO;

final class CartController
{
    public static function index(): never
    {
        $user = AuthMiddleware::requireAuth();
        $pdo = Database::connection();
        Response::ok(self::fetchCartSummary($pdo, (int) $user['id']));
    }

    public static function add(): never
    {
        $user = AuthMiddleware::requireAuth();
        $body = Response::readJsonBody();
        $offerId = (int) ($body['offer_id'] ?? 0);
        $quantity = max(1, min(10, (int) ($body['quantity'] ?? 1)));

        if ($offerId <= 0) {
            Response::error('A valid seller offer is required.', 422);
        }

        $pdo = Database::connection();
        $offerStmt = $pdo->prepare(
            'SELECT id, product_id, stock_quantity, is_available FROM product_offers WHERE id = :id LIMIT 1'
        );
        $offerStmt->execute([':id' => $offerId]);
        $offer = $offerStmt->fetch(PDO::FETCH_ASSOC);

        if (!$offer || !(bool) $offer['is_available'] || (int) $offer['stock_quantity'] < 1) {
            Response::error('Selected seller offer is currently out of stock.', 409);
        }

        // Prevent duplicate product+seller entries by upserting quantity
        $existingStmt = $pdo->prepare(
            'SELECT id, quantity FROM cart_items WHERE user_id = :uid AND offer_id = :oid LIMIT 1'
        );
        $existingStmt->execute([':uid' => (int) $user['id'], ':oid' => $offerId]);
        $existing = $existingStmt->fetch(PDO::FETCH_ASSOC);

        $maxStock = min(10, (int) $offer['stock_quantity']);
        if ($existing) {
            $newQty = min($maxStock, (int) $existing['quantity'] + $quantity);
            $upd = $pdo->prepare('UPDATE cart_items SET quantity = :qty WHERE id = :id');
            $upd->execute([':qty' => $newQty, ':id' => (int) $existing['id']]);
        } else {
            $ins = $pdo->prepare(
                'INSERT INTO cart_items (user_id, product_id, offer_id, quantity)
                 VALUES (:uid, :pid, :oid, :qty)'
            );
            $ins->execute([
                ':uid' => (int) $user['id'],
                ':pid' => (int) $offer['product_id'],
                ':oid' => $offerId,
                ':qty' => min($maxStock, $quantity),
            ]);
        }

        Response::ok(self::fetchCartSummary($pdo, (int) $user['id']), 201);
    }

    public static function update(int $id): never
    {
        $user = AuthMiddleware::requireAuth();
        $body = Response::readJsonBody();
        $quantity = (int) ($body['quantity'] ?? 1);

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT ci.id, o.stock_quantity
             FROM cart_items ci
             INNER JOIN product_offers o ON o.id = ci.offer_id
             WHERE ci.id = :id AND ci.user_id = :uid LIMIT 1'
        );
        $stmt->execute([':id' => $id, ':uid' => (int) $user['id']]);
        $item = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$item) {
            Response::error('Cart item not found.', 404);
        }

        if ($quantity <= 0) {
            $del = $pdo->prepare('DELETE FROM cart_items WHERE id = :id AND user_id = :uid');
            $del->execute([':id' => $id, ':uid' => (int) $user['id']]);
        } else {
            $safeQty = min(10, min((int) $item['stock_quantity'], $quantity));
            $upd = $pdo->prepare('UPDATE cart_items SET quantity = :qty WHERE id = :id AND user_id = :uid');
            $upd->execute([':qty' => max(1, $safeQty), ':id' => $id, ':uid' => (int) $user['id']]);
        }

        Response::ok(self::fetchCartSummary($pdo, (int) $user['id']));
    }

    public static function remove(int $id): never
    {
        $user = AuthMiddleware::requireAuth();
        $pdo = Database::connection();
        $del = $pdo->prepare('DELETE FROM cart_items WHERE id = :id AND user_id = :uid');
        $del->execute([':id' => $id, ':uid' => (int) $user['id']]);
        Response::ok(self::fetchCartSummary($pdo, (int) $user['id']));
    }

    public static function merge(): never
    {
        $user = AuthMiddleware::requireAuth();
        $body = Response::readJsonBody();
        $guestItems = is_array($body['items'] ?? null) ? $body['items'] : [];
        $pdo = Database::connection();

        foreach ($guestItems as $entry) {
            $offerId = (int) ($entry['offer_id'] ?? 0);
            $qty = max(1, min(10, (int) ($entry['quantity'] ?? 1)));
            if ($offerId <= 0) {
                continue;
            }
            $offerStmt = $pdo->prepare(
                'SELECT id, product_id, stock_quantity, is_available FROM product_offers WHERE id = :id LIMIT 1'
            );
            $offerStmt->execute([':id' => $offerId]);
            $offer = $offerStmt->fetch(PDO::FETCH_ASSOC);
            if (!$offer || !(bool) $offer['is_available'] || (int) $offer['stock_quantity'] < 1) {
                continue;
            }

            $existingStmt = $pdo->prepare(
                'SELECT id, quantity FROM cart_items WHERE user_id = :uid AND offer_id = :oid LIMIT 1'
            );
            $existingStmt->execute([':uid' => (int) $user['id'], ':oid' => $offerId]);
            $existing = $existingStmt->fetch(PDO::FETCH_ASSOC);

            $maxStock = min(10, (int) $offer['stock_quantity']);
            if ($existing) {
                $upd = $pdo->prepare('UPDATE cart_items SET quantity = :qty WHERE id = :id');
                $upd->execute([
                    ':qty' => min($maxStock, (int) $existing['quantity'] + $qty),
                    ':id' => (int) $existing['id'],
                ]);
            } else {
                $ins = $pdo->prepare(
                    'INSERT INTO cart_items (user_id, product_id, offer_id, quantity) VALUES (:uid, :pid, :oid, :qty)'
                );
                $ins->execute([
                    ':uid' => (int) $user['id'],
                    ':pid' => (int) $offer['product_id'],
                    ':oid' => $offerId,
                    ':qty' => min($maxStock, $qty),
                ]);
            }
        }

        Response::ok(self::fetchCartSummary($pdo, (int) $user['id']));
    }

    public static function fetchCartSummary(PDO $pdo, int $userId): array
    {
        $sql = 'SELECT
                    ci.id, ci.product_id, ci.offer_id, ci.quantity,
                    p.title, p.slug, p.image_url, p.drm_launcher,
                    pl.name AS platform_name, pl.slug AS platform_slug,
                    r.name AS region_name, r.code AS region_code,
                    s.id AS seller_id, s.name AS seller_name, s.rating AS seller_rating,
                    o.price, o.original_price, o.stock_quantity, o.is_available
                FROM cart_items ci
                INNER JOIN products p ON p.id = ci.product_id
                INNER JOIN product_offers o ON o.id = ci.offer_id
                INNER JOIN sellers s ON s.id = o.seller_id
                INNER JOIN platforms pl ON pl.id = p.platform_id
                INNER JOIN regions r ON r.id = o.region_id
                WHERE ci.user_id = :uid
                ORDER BY ci.created_at DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':uid' => $userId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $subtotal = 0.0;
        $itemCount = 0;
        $items = [];

        foreach ($rows as $row) {
            $price = (float) $row['price'];
            $qty = (int) $row['quantity'];
            $lineTotal = round($price * $qty, 2);
            $subtotal += $lineTotal;
            $itemCount += $qty;

            $items[] = [
                'id' => (int) $row['id'],
                'product_id' => (int) $row['product_id'],
                'offer_id' => (int) $row['offer_id'],
                'quantity' => $qty,
                'title' => (string) $row['title'],
                'slug' => (string) $row['slug'],
                'image_url' => (string) $row['image_url'],
                'drm_launcher' => (string) $row['drm_launcher'],
                'platform_name' => (string) $row['platform_name'],
                'region_name' => (string) $row['region_name'],
                'seller_id' => (int) $row['seller_id'],
                'seller_name' => (string) $row['seller_name'],
                'seller_rating' => (float) $row['seller_rating'],
                'unit_price' => $price,
                'original_price' => (float) $row['original_price'],
                'line_total' => $lineTotal,
                'stock_quantity' => (int) $row['stock_quantity'],
                'is_available' => (bool) $row['is_available'],
            ];
        }

        $serviceFee = $subtotal > 0 ? round(min(2.49, $subtotal * 0.03), 2) : 0.0;
        $total = round($subtotal + $serviceFee, 2);

        return [
            'items' => $items,
            'item_count' => $itemCount,
            'subtotal' => round($subtotal, 2),
            'service_fee' => $serviceFee,
            'total' => $total,
        ];
    }
}
