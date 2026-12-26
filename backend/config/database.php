<?php
declare(strict_types=1);

namespace GameVault\Config;

use PDO;
use PDOException;

final class Database
{
    private static ?PDO $instance = null;

    public static function connection(): PDO
    {
        if (self::$instance instanceof PDO) {
            return self::$instance;
        }

        $host = Env::get('DB_HOST', '127.0.0.1');
        $port = Env::get('DB_PORT', '3306');
        $name = Env::get('DB_NAME', 'gamevault');
        $user = Env::get('DB_USER', 'root');
        $pass = Env::get('DB_PASS', '');
        $charset = trim(Env::get('DB_CHARSET', 'utf8mb4'));

        if ($charset === '' || !preg_match('/^[a-zA-Z0-9_]+$/', $charset)) {
            $charset = 'utf8mb4';
        }

        $dsn = "mysql:host={$host};port={$port};dbname={$name};charset={$charset}";

        $initCommand = strtolower($charset) === 'utf8mb4'
            ? 'SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci'
            : "SET NAMES {$charset}";

        try {
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_STRINGIFY_FETCHES => false,
            ];

            if (defined('PDO::MYSQL_ATTR_INIT_COMMAND')) {
                $options[PDO::MYSQL_ATTR_INIT_COMMAND] = $initCommand;
            }

            // Enable TLS for hosted database connections.
            $sslEnabled = filter_var(
                Env::get('DB_SSL', 'false'),
                FILTER_VALIDATE_BOOLEAN
            );

            if ($sslEnabled) {
                if (!defined('PDO::MYSQL_ATTR_SSL_CA')) {
                    throw new PDOException('PDO MySQL SSL support is unavailable.');
                }

                $caPath = Env::get(
                    'DB_SSL_CA',
                    '/etc/ssl/certs/ca-certificates.crt'
                );

                if (!is_file($caPath)) {
                    throw new PDOException('MySQL SSL CA certificate file not found.');
                }

                $options[PDO::MYSQL_ATTR_SSL_CA] = $caPath;

                if (defined('PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT')) {
                    $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
                }
            }

            self::$instance = new PDO($dsn, $user, $pass, $options);
            self::$instance->exec($initCommand);

            return self::$instance;

        } catch (PDOException $e) {
            error_log('GameVault DB connection failed: ' . $e->getMessage());

            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');

            echo json_encode([
                'success' => false,
                'error' => 'Database connection unavailable. Please verify MySQL configuration.',
            ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

            exit;
        }
    }
}
