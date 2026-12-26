<?php
declare(strict_types=1);

namespace GameVault\Middleware;

use GameVault\Config\Database;
use GameVault\Utils\Response;
use PDO;

final class AuthMiddleware
{
    public static function currentUser(): ?array
    {
        $token = self::extractBearerToken();
        if ($token === null) {
            return null;
        }

        $tokenHash = hash('sha256', $token);
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'SELECT u.id, u.full_name, u.email, u.role, u.avatar_initials, u.created_at
             FROM user_sessions s
             INNER JOIN users u ON u.id = s.user_id
             WHERE s.token_hash = :token_hash AND s.expires_at > UTC_TIMESTAMP()
             LIMIT 1'
        );
        $stmt->execute([':token_hash' => $tokenHash]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        return $user ?: null;
    }

    public static function requireAuth(): array
    {
        $user = self::currentUser();
        if ($user === null) {
            Response::error('Authentication required. Please sign in to continue.', 401);
        }
        return $user;
    }

    public static function requireAdmin(): array
    {
        $user = self::requireAuth();
        if (($user['role'] ?? '') !== 'admin') {
            Response::error('Forbidden: Administrator privileges are required.', 403);
        }
        return $user;
    }

    public static function extractBearerToken(): ?string
    {
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if ($header === '' && function_exists('getallheaders')) {
            $headers = getallheaders();
            if (is_array($headers)) {
                foreach ($headers as $key => $value) {
                    if (strtolower((string) $key) === 'authorization') {
                        $header = (string) $value;
                        break;
                    }
                }
            }
        }
        if (preg_match('/^Bearer\s+([a-f0-9]{32,128})$/i', trim($header), $matches) === 1) {
            return $matches[1];
        }
        return null;
    }
}
