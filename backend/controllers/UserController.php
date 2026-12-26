<?php
declare(strict_types=1);

namespace GameVault\Controllers;

use GameVault\Config\Database;
use GameVault\Middleware\AuthMiddleware;
use GameVault\Utils\Response;
use GameVault\Utils\Validator;
use PDO;

final class UserController
{
    public static function profile(): never
    {
        $user = AuthMiddleware::requireAuth();
        $pdo = Database::connection();
        $uid = (int) $user['id'];

        // Query orders and digital_keys separately to prevent cartesian join multiplication of total_spent
        $orderStmt = $pdo->prepare(
            "SELECT
                COUNT(*) AS paid_orders,
                COALESCE(SUM(total_amount), 0) AS total_spent
             FROM orders
             WHERE user_id = :uid AND status = 'paid'"
        );
        $orderStmt->execute([':uid' => $uid]);
        $orderStats = $orderStmt->fetch(PDO::FETCH_ASSOC) ?: [];

        $keyStmt = $pdo->prepare('SELECT COUNT(*) FROM digital_keys WHERE user_id = :uid');
        $keyStmt->execute([':uid' => $uid]);
        $totalKeys = (int) $keyStmt->fetchColumn();

        Response::ok([
            'user' => $user,
            'stats' => [
                'paid_orders' => (int) ($orderStats['paid_orders'] ?? 0),
                'total_spent' => round((float) ($orderStats['total_spent'] ?? 0), 2),
                'total_keys' => $totalKeys,
            ],
        ]);
    }

    public static function updateProfile(): never
    {
        $user = AuthMiddleware::requireAuth();
        $body = Response::readJsonBody();
        $fullName = Validator::cleanString($body['full_name'] ?? '', 120);

        if (mb_strlen($fullName) < 2) {
            Response::error('Full name must be at least 2 characters.', 422);
        }

        $parts = preg_split('/\s+/', trim($fullName)) ?: [];
        $initials = '';
        foreach (array_slice($parts, 0, 2) as $part) {
            $initials .= strtoupper(mb_substr($part, 0, 1));
        }
        $initials = $initials !== '' ? $initials : 'GV';

        $pdo = Database::connection();
        $stmt = $pdo->prepare('UPDATE users SET full_name = :name, avatar_initials = :initials WHERE id = :uid');
        $stmt->execute([':name' => $fullName, ':initials' => $initials, ':uid' => (int) $user['id']]);

        if (!empty($body['new_password'])) {
            $currentPassword = (string) ($body['current_password'] ?? '');
            $newPassword = (string) $body['new_password'];
            if (strlen($newPassword) < 8) {
                Response::error('New password must be at least 8 characters.', 422);
            }
            $uStmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = :uid LIMIT 1');
            $uStmt->execute([':uid' => (int) $user['id']]);
            $hash = (string) $uStmt->fetchColumn();
            if (!password_verify($currentPassword, $hash)) {
                Response::error('Current password is incorrect.', 401);
            }
            $pwUpd = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE id = :uid');
            $pwUpd->execute([
                ':hash' => password_hash($newPassword, PASSWORD_BCRYPT),
                ':uid' => (int) $user['id'],
            ]);
        }

        $user['full_name'] = $fullName;
        $user['avatar_initials'] = $initials;
        Response::ok(['user' => $user]);
    }

    public static function keys(): never
    {
        $user = AuthMiddleware::requireAuth();
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'SELECT dk.id, dk.key_code, dk.is_demo, dk.created_at,
                    o.order_number, o.id AS order_id,
                    p.id AS product_id, p.title AS product_title, p.image_url, p.drm_launcher,
                    pl.name AS platform_name,
                    oi.seller_name, oi.region_name
             FROM digital_keys dk
             INNER JOIN orders o ON o.id = dk.order_id
             INNER JOIN order_items oi ON oi.id = dk.order_item_id
             INNER JOIN products p ON p.id = dk.product_id
             INNER JOIN platforms pl ON pl.id = p.platform_id
             WHERE dk.user_id = :uid
             ORDER BY dk.created_at DESC, dk.id DESC'
        );
        $stmt->execute([':uid' => (int) $user['id']]);
        $rows = array_map(static function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'key_code' => (string) $row['key_code'],
                'is_demo' => (bool) $row['is_demo'],
                'created_at' => (string) $row['created_at'],
                'order_number' => (string) $row['order_number'],
                'order_id' => (int) $row['order_id'],
                'product_id' => (int) $row['product_id'],
                'product_title' => (string) $row['product_title'],
                'image_url' => (string) $row['image_url'],
                'drm_launcher' => (string) $row['drm_launcher'],
                'platform_name' => (string) $row['platform_name'],
                'seller_name' => (string) $row['seller_name'],
                'region_name' => (string) $row['region_name'],
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($rows);
    }
}
