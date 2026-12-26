<?php
declare(strict_types=1);

namespace GameVault\Services;

final class MockPaymentService
{
    /**
     * Simulates a payment authorization without collecting or storing real card data.
     * Supports deterministic simulated decline via $simulateFailure = true for testing.
     */
    public static function process(float $amount, string $method, bool $simulateFailure = false): array
    {
        $allowedMethods = ['simulated_card', 'simulated_paypal', 'simulated_apple_pay', 'simulated_sepa'];
        $safeMethod = in_array($method, $allowedMethods, true) ? $method : 'simulated_card';
        $txRef = 'SIM-' . strtoupper(bin2hex(random_bytes(6)));

        if ($amount <= 0) {
            return [
                'approved' => false,
                'payment_method' => $safeMethod,
                'transaction_ref' => $txRef,
                'failure_reason' => 'Invalid payment amount.',
            ];
        }

        if ($simulateFailure) {
            return [
                'approved' => false,
                'payment_method' => $safeMethod,
                'transaction_ref' => $txRef,
                'failure_reason' => 'Simulated issuer decline (test mode). No charge was made.',
            ];
        }

        return [
            'approved' => true,
            'payment_method' => $safeMethod,
            'transaction_ref' => $txRef,
            'failure_reason' => null,
        ];
    }
}
