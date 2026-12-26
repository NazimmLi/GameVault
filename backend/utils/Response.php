<?php
declare(strict_types=1);

namespace GameVault\Utils;

use GameVault\Config\Env;

final class Response
{
    public static function applyCors(): void
    {
        $rawOrigins = Env::get('CORS_ORIGIN', 'http://localhost:3000,http://localhost:5173');
        $allowedOrigins = array_values(array_filter(array_map('trim', explode(',', $rawOrigins))));
        $requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';

        if ($requestOrigin !== '' && in_array($requestOrigin, $allowedOrigins, true)) {
            header("Access-Control-Allow-Origin: {$requestOrigin}");
            header('Vary: Origin');
            header('Access-Control-Allow-Credentials: true');
        }
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
        header('X-Content-Type-Options: nosniff');
    }

    public static function json(array $payload, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        exit;
    }

    public static function ok(mixed $data, int $status = 200, array $meta = []): never
    {
        $body = ['success' => true, 'data' => $data];
        if (!empty($meta)) {
            $body['meta'] = $meta;
        }
        self::json($body, $status);
    }

    public static function error(string $message, int $status = 400, array $details = []): never
    {
        $body = ['success' => false, 'error' => $message];
        if (!empty($details)) {
            $body['details'] = $details;
        }
        self::json($body, $status);
    }

    public static function readJsonBody(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') {
            return [];
        }
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            self::error('Invalid JSON request payload.', 400);
        }
        return $decoded;
    }
}
