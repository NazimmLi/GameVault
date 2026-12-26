<?php
declare(strict_types=1);

namespace GameVault\Utils;

final class KeyGenerator
{
    private const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    /**
     * Generates a clearly labeled simulated DEMO digital product key.
     * Never presented as a genuine third-party activation code.
     */
    public static function generateDemoKey(): string
    {
        $segments = ['DEMO'];
        $max = strlen(self::ALPHABET) - 1;
        for ($s = 0; $s < 3; $s++) {
            $seg = '';
            for ($i = 0; $i < 4; $i++) {
                $seg .= self::ALPHABET[random_int(0, $max)];
            }
            $segments[] = $seg;
        }
        return implode('-', $segments);
    }

    public static function generateOrderNumber(): string
    {
        $date = gmdate('Ymd');
        $suffix = strtoupper(bin2hex(random_bytes(3)));
        return "GV-{$date}-{$suffix}";
    }
}
