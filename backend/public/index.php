<?php
declare(strict_types=1);

date_default_timezone_set('UTC');

/**
 * GameVault PHP 8.2+ REST API Front Controller
 * Run locally with: php -S localhost:8000 -t backend/public backend/public/index.php
 */

$baseDir = dirname(__DIR__);

// Serve static uploaded images when running under PHP built-in server
$requestUri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (php_sapi_name() === 'cli-server' && str_starts_with($requestUri, '/uploads/')) {
    $uploadsRoot = realpath(__DIR__ . '/uploads');
    $candidate = realpath(__DIR__ . $requestUri);
    if ($uploadsRoot !== false && $candidate !== false && str_starts_with($candidate, $uploadsRoot . DIRECTORY_SEPARATOR) && is_file($candidate)) {
        return false;
    }
}

// PSR-4 style autoloader for GameVault\* namespace (zero Composer dependencies)
spl_autoload_register(static function (string $class) use ($baseDir): void {
    $prefix = 'GameVault\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $parts = explode('\\', $relative);
    if (count($parts) < 2) {
        return;
    }
    $folder = strtolower(array_shift($parts));
    $file = $baseDir . '/' . $folder . '/' . implode('/', $parts) . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

use GameVault\Config\Env;
use GameVault\Routes\ApiRouter;
use GameVault\Utils\Response;

Env::load($baseDir . '/.env');
Env::load(dirname($baseDir) . '/.env');
Response::applyCors();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

ApiRouter::dispatch($_SERVER['REQUEST_METHOD'] ?? 'GET', $requestUri);
