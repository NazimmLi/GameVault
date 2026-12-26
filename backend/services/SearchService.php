<?php
declare(strict_types=1);

namespace GameVault\Services;

use GameVault\Models\ProductModel;
use PDO;

final class SearchService
{
    /**
     * Combines SQL partial matching with multi-word typo-tolerant Levenshtein + token similarity scoring.
     */
    public static function search(PDO $pdo, string $query, int $limit = 12): array
    {
        $needle = mb_strtolower(trim($query));
        if ($needle === '') {
            return [];
        }

        $sql = ProductModel::BASE_SELECT . ' WHERE p.is_active = 1 GROUP BY p.id';
        $rows = $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC);
        $queryTokens = array_values(array_filter(preg_split('/\s+/', $needle) ?: []));
        $scored = [];

        foreach ($rows as $raw) {
            $prod = ProductModel::hydrateRow($raw);
            $titleLower = mb_strtolower($prod['title']);
            $platformLower = mb_strtolower($prod['platform_name']);
            $categoryLower = mb_strtolower($prod['category_name']);
            $publisherLower = mb_strtolower($prod['publisher']);
            $score = 0;

            if ($titleLower === $needle) {
                $score = 100;
            } elseif (str_starts_with($titleLower, $needle)) {
                $score = 92;
            } elseif (str_contains($titleLower, $needle)) {
                $score = 82;
            } elseif (
                str_contains($platformLower, $needle) ||
                str_contains($categoryLower, $needle) ||
                str_contains($publisherLower, $needle)
            ) {
                $score = 66;
            } else {
                // Multi-word typo tolerance against individual title words & full title
                $words = array_values(array_filter(preg_split('/[\s:\-\']+/', $titleLower) ?: []));
                $bestWordScore = 0;
                foreach ($queryTokens as $qt) {
                    foreach ($words as $word) {
                        $dist = levenshtein($qt, $word);
                        $maxLen = max(strlen($qt), strlen($word));
                        $threshold = $maxLen >= 7 ? 3 : ($maxLen >= 4 ? 2 : 1);
                        if ($dist <= $threshold) {
                            $bestWordScore = max($bestWordScore, 74 - ($dist * 13));
                        } elseif (strlen($qt) >= 3 && str_starts_with($word, substr($qt, 0, 3)) && $dist <= 3) {
                            $bestWordScore = max($bestWordScore, 48);
                        }
                    }
                }
                if ($bestWordScore === 0 && strlen($needle) >= 4) {
                    similar_text($needle, $titleLower, $pct);
                    if ($pct >= 52.0) {
                        $bestWordScore = (int) round($pct);
                    }
                }
                $score = $bestWordScore;
            }

            if ($score > 0) {
                $prod['match_score'] = $score;
                $scored[] = $prod;
            }
        }

        usort($scored, static function (array $a, array $b): int {
            return ($b['match_score'] <=> $a['match_score']) ?: ($b['sales_count'] <=> $a['sales_count']);
        });

        return array_slice($scored, 0, max(1, min($limit, 50)));
    }
}
