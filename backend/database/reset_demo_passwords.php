<?php
declare(strict_types=1);

/**
 * CLI helper to set custom bcrypt hashes for the local MySQL demo accounts.
 * Usage: php backend/database/reset_demo_passwords.php <customer_pass> <admin_pass>
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('CLI only');
}

require_once dirname(__DIR__) . '/config/env.php';
require_once dirname(__DIR__) . '/config/database.php';

use GameVault\Config\Database;
use GameVault\Config\Env;

Env::load(dirname(__DIR__) . '/.env');
Env::load(dirname(__DIR__, 2) . '/.env');
$pdo = Database::connection();

$customerPass = $argv[1] ?? '';
$adminPass = $argv[2] ?? '';

if (strlen($customerPass) < 8 || strlen($adminPass) < 8) {
    fwrite(STDERR, "Usage: php backend/database/reset_demo_passwords.php <customer_password_min8> <admin_password_min8>\n");
    exit(1);
}

$upd = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE email = :email');
$upd->execute([':hash' => password_hash($customerPass, PASSWORD_BCRYPT), ':email' => 'alex@gamevault.demo']);
$upd->execute([':hash' => password_hash($adminPass, PASSWORD_BCRYPT), ':email' => 'admin@gamevault.demo']);

echo "Updated bcrypt password hashes for demo customer and demo admin.\n";
