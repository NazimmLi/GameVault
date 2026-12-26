<?php
declare(strict_types=1);

namespace GameVault\Controllers;

use GameVault\Config\Database;
use GameVault\Config\Env;
use GameVault\Middleware\AuthMiddleware;
use GameVault\Utils\Response;
use GameVault\Utils\Validator;
use PDO;

final class AuthController
{
    public static function register(): never
    {
        $body = Response::readJsonBody();
        $fullName = Validator::cleanString($body['full_name'] ?? '', 120);
        $email = strtolower(Validator::cleanString($body['email'] ?? '', 190));
        $password = (string) ($body['password'] ?? '');
        $confirm = (string) ($body['confirm_password'] ?? $password);

        if (mb_strlen($fullName) < 2) {
            Response::error('Full name must be at least 2 characters.', 422);
        }
        if (!Validator::isValidEmail($email)) {
            Response::error('Please enter a valid email address.', 422);
        }
        if (strlen($password) < 8) {
            Response::error('Password must be at least 8 characters long.', 422);
        }
        if ($password !== $confirm) {
            Response::error('Password confirmation does not match.', 422);
        }

        $pdo = Database::connection();
        $check = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $check->execute([':email' => $email]);
        if ($check->fetch()) {
            Response::error('An account with this email already exists.', 409);
        }

        $initials = self::makeInitials($fullName);
        $hash = password_hash($password, PASSWORD_BCRYPT);

        $stmt = $pdo->prepare(
            'INSERT INTO users (full_name, email, password_hash, role, avatar_initials)
             VALUES (:full_name, :email, :password_hash, :role, :initials)'
        );
        $stmt->execute([
            ':full_name' => $fullName,
            ':email' => $email,
            ':password_hash' => $hash,
            ':role' => 'customer',
            ':initials' => $initials,
        ]);

        $userId = (int) $pdo->lastInsertId();
        $token = self::issueSession($pdo, $userId);

        Response::ok([
            'token' => $token,
            'user' => [
                'id' => $userId,
                'full_name' => $fullName,
                'email' => $email,
                'role' => 'customer',
                'avatar_initials' => $initials,
            ],
        ], 201);
    }

    public static function login(): never
    {
        $body = Response::readJsonBody();
        $email = strtolower(Validator::cleanString($body['email'] ?? '', 190));
        $password = (string) ($body['password'] ?? '');

        if (!Validator::isValidEmail($email) || $password === '') {
            Response::error('Please provide a valid email and password.', 422);
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT id, full_name, email, password_hash, role, avatar_initials, created_at
             FROM users WHERE email = :email LIMIT 1'
        );
        $stmt->execute([':email' => $email]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, (string) $user['password_hash'])) {
            Response::error('Invalid email or password.', 401);
        }

        $token = self::issueSession($pdo, (int) $user['id']);

        Response::ok([
            'token' => $token,
            'user' => [
                'id' => (int) $user['id'],
                'full_name' => (string) $user['full_name'],
                'email' => (string) $user['email'],
                'role' => (string) $user['role'],
                'avatar_initials' => (string) ($user['avatar_initials'] ?? ''),
                'created_at' => (string) $user['created_at'],
            ],
        ]);
    }

    public static function logout(): never
    {
        $token = AuthMiddleware::extractBearerToken();
        if ($token !== null) {
            $pdo = Database::connection();
            $stmt = $pdo->prepare('DELETE FROM user_sessions WHERE token_hash = :hash');
            $stmt->execute([':hash' => hash('sha256', $token)]);
        }
        Response::ok(['logged_out' => true]);
    }

    public static function me(): never
    {
        $user = AuthMiddleware::requireAuth();
        Response::ok(['user' => $user]);
    }

    public static function adminBootstrapStatus(): never
    {
        $pdo = Database::connection();
        $count = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn();
        $envConfigured = Env::get('ADMIN_BOOTSTRAP_PASSCODE', '') !== '';
        Response::ok([
            'has_admin' => $count > 0 || $envConfigured,
            'can_claim_admin' => $count === 0 && !$envConfigured,
        ]);
    }

    public static function claimAdmin(): never
    {
        $pdo = Database::connection();
        $envPass = Env::get('ADMIN_BOOTSTRAP_PASSCODE', '');
        $count = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn();

        if ($count > 0 || $envPass !== '') {
            Response::error('Admin account is already configured.', 403);
        }

        $body = Response::readJsonBody();
        $fullName = Validator::cleanString($body['full_name'] ?? 'Store Administrator', 120);
        $email = strtolower(Validator::cleanString($body['email'] ?? '', 190));
        $password = (string) ($body['password'] ?? '');

        if (mb_strlen($fullName) < 2 || !Validator::isValidEmail($email) || strlen($password) < 8) {
            Response::error('Provide a valid name, admin email, and a password of at least 8 characters.', 422);
        }

        $existsStmt = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $existsStmt->execute([':email' => $email]);
        if ($existsStmt->fetch()) {
            Response::error('An account with this email already exists.', 409);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $initials = self::makeInitials($fullName);

        $stmt = $pdo->prepare(
            'INSERT INTO users (full_name, email, password_hash, role, avatar_initials)
             VALUES (:full_name, :email, :password_hash, :role, :initials)'
        );
        $stmt->execute([
            ':full_name' => $fullName,
            ':email' => $email,
            ':password_hash' => $hash,
            ':role' => 'admin',
            ':initials' => $initials,
        ]);

        $userId = (int) $pdo->lastInsertId();
        $token = self::issueSession($pdo, $userId);

        Response::ok([
            'token' => $token,
            'user' => [
                'id' => $userId,
                'full_name' => $fullName,
                'email' => $email,
                'role' => 'admin',
                'avatar_initials' => $initials,
            ],
        ], 201);
    }

    private static function issueSession(PDO $pdo, int $userId): string
    {
        $rawToken = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $rawToken);
        $hours = max(1, (int) Env::get('SESSION_LIFETIME_HOURS', '24'));
        $expiresAt = gmdate('Y-m-d H:i:s', time() + ($hours * 3600));

        $stmt = $pdo->prepare(
            'INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES (:uid, :hash, :exp)'
        );
        $stmt->execute([
            ':uid' => $userId,
            ':hash' => $tokenHash,
            ':exp' => $expiresAt,
        ]);

        return $rawToken;
    }

    private static function makeInitials(string $name): string
    {
        $parts = preg_split('/\s+/', trim($name)) ?: [];
        $initials = '';
        foreach (array_slice($parts, 0, 2) as $part) {
            $initials .= strtoupper(mb_substr($part, 0, 1));
        }
        return $initials !== '' ? $initials : 'GV';
    }
}
