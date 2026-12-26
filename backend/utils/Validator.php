<?php
declare(strict_types=1);

namespace GameVault\Utils;

final class Validator
{
    public static function cleanString(mixed $value, int $maxLength = 255): string
    {
        $str = trim((string) ($value ?? ''));
        if (mb_strlen($str) > $maxLength) {
            $str = mb_substr($str, 0, $maxLength);
        }
        return $str;
    }

    public static function isValidEmail(string $email): bool
    {
        return filter_var($email, FILTER_VALIDATE_EMAIL) !== false && strlen($email) <= 190;
    }

    public static function isSafeImageUrl(string $url): bool
    {
        $trimmed = trim($url);
        if ($trimmed === '') {
            return false;
        }
        if (str_starts_with($trimmed, 'art:')) {
            return preg_match('/^art:[a-z0-9\-]{2,64}$/', $trimmed) === 1;
        }
        if (str_starts_with($trimmed, '/src/assets/') || str_starts_with($trimmed, '/uploads/')) {
            return !str_contains($trimmed, '..');
        }
        $parsed = parse_url($trimmed);
        return is_array($parsed)
            && isset($parsed['scheme'])
            && in_array(strtolower($parsed['scheme']), ['https', 'http'], true);
    }

    public static function slugify(string $text): string
    {
        $slug = strtolower(trim($text));
        $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? '';
        $slug = trim($slug, '-');
        return $slug !== '' ? $slug : 'item-' . bin2hex(random_bytes(3));
    }
}
