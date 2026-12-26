<?php
declare(strict_types=1);

namespace GameVault\Config;

final class Env
{
    /** @var array<string, bool> */
    private static array $loadedFiles = [];

    public static function load(string $envFile): void
    {
        if (isset(self::$loadedFiles[$envFile]) || !is_file($envFile)) {
            self::$loadedFiles[$envFile] = true;
            return;
        }

        $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            return;
        }

        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                continue;
            }
            $pos = strpos($trimmed, '=');
            if ($pos === false) {
                continue;
            }
            $key = trim(substr($trimmed, 0, $pos));
            $val = trim(substr($trimmed, $pos + 1));
            $val = trim($val, "\"'");
            if ($key !== '' && getenv($key) === false) {
                putenv("{$key}={$val}");
                $_ENV[$key] = $val;
            }
        }
        self::$loadedFiles[$envFile] = true;
    }

    public static function get(string $key, string $default = ''): string
    {
        $val = getenv($key);
        if ($val === false) {
            return $default;
        }
        return (string) $val;
    }
}
