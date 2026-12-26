<?php
declare(strict_types=1);

namespace GameVault\Controllers;

use GameVault\Config\Database;
use GameVault\Middleware\AuthMiddleware;
use GameVault\Services\MockPaymentService;
use GameVault\Utils\KeyGenerator;
use GameVault\Utils\Response;
use GameVault\Utils\Validator;
use PDO;
use Throwable;

final class CheckoutController
{
    public static function checkout(): never
    {
        $user = AuthMiddleware::requireAuth();
        $body = Response::readJsonBody();

        $customerName = Validator::cleanString($body['customer_name'] ?? $user['full_name'], 120);
        $customerEmail = strtolower(Validator::cleanString($body['customer_email'] ?? $user['email'], 190));
        $billingCountry = Validator::cleanString($body['billing_country'] ?? 'European Union', 80);
        $paymentMethod = Validator::cleanString($body['payment_method'] ?? 'simulated_card', 50);
        $simulateFailure = (bool) ($body['simulate_failure'] ?? false);

        if (mb_strlen($customerName) < 2 || !Validator::isValidEmail($customerEmail)) {
            Response::error('Please provide a valid customer name and email for order delivery.', 422);
        }

        $pdo = Database::connection();

        try {
            $pdo->beginTransaction();

            // Fetch authoritative cart items & lock offer rows FOR UPDATE
            $cartSql = 'SELECT
                            ci.id AS cart_item_id, ci.quantity,
                            o.id AS offer_id, o.product_id, o.seller_id, o.price, o.stock_quantity, o.is_available,
                            p.title AS product_title,
                            s.name AS seller_name,
                            pl.name AS platform_name,
                            r.name AS region_name
                        FROM cart_items ci
                        INNER JOIN product_offers o ON o.id = ci.offer_id
                        INNER JOIN products p ON p.id = o.product_id
                        INNER JOIN sellers s ON s.id = o.seller_id
                        INNER JOIN platforms pl ON pl.id = p.platform_id
                        INNER JOIN regions r ON r.id = o.region_id
                        WHERE ci.user_id = :uid
                        FOR UPDATE';
            $stmt = $pdo->prepare($cartSql);
            $stmt->execute([':uid' => (int) $user['id']]);
            $cartRows = $stmt->fetchAll(PDO::FETCH_ASSOC);

            if (empty($cartRows)) {
                $pdo->rollBack();
                Response::error('Your shopping cart is empty.', 400);
            }

            // Server-side price & inventory verification (never trust client totals)
            $subtotal = 0.0;
            foreach ($cartRows as $row) {
                $qty = (int) $row['quantity'];
                if (!(bool) $row['is_available'] || (int) $row['stock_quantity'] < $qty) {
                    $pdo->rollBack();
                    Response::error("Insufficient stock for {$row['product_title']} from {$row['seller_name']}.", 409);
                }
                $subtotal += round((float) $row['price'] * $qty, 2);
            }

            $serviceFee = round(min(2.49, $subtotal * 0.03), 2);
            $totalAmount = round($subtotal + $serviceFee, 2);
            $orderNumber = KeyGenerator::generateOrderNumber();

            // Simulated payment authorization
            $payment = MockPaymentService::process($totalAmount, $paymentMethod, $simulateFailure);

            $orderStatus = $payment['approved'] ? 'paid' : 'failed';
            $orderIns = $pdo->prepare(
                'INSERT INTO orders (order_number, user_id, customer_name, customer_email, billing_country, subtotal, service_fee, total_amount, status)
                 VALUES (:num, :uid, :cname, :cemail, :country, :sub, :fee, :total, :status)'
            );
            $orderIns->execute([
                ':num' => $orderNumber,
                ':uid' => (int) $user['id'],
                ':cname' => $customerName,
                ':cemail' => $customerEmail,
                ':country' => $billingCountry,
                ':sub' => $subtotal,
                ':fee' => $serviceFee,
                ':total' => $totalAmount,
                ':status' => $orderStatus,
            ]);
            $orderId = (int) $pdo->lastInsertId();

            $payIns = $pdo->prepare(
                'INSERT INTO payments (order_id, payment_method, transaction_ref, amount, currency, status, failure_reason)
                 VALUES (:oid, :method, :txref, :amt, :curr, :status, :reason)'
            );
            $payIns->execute([
                ':oid' => $orderId,
                ':method' => $payment['payment_method'],
                ':txref' => $payment['transaction_ref'],
                ':amt' => $totalAmount,
                ':curr' => 'EUR',
                ':status' => $payment['approved'] ? 'succeeded' : 'failed',
                ':reason' => $payment['failure_reason'],
            ]);

            if (!$payment['approved']) {
                $pdo->commit();
                Response::json([
                    'success' => false,
                    'error' => $payment['failure_reason'] ?? 'Simulated payment failed.',
                    'data' => [
                        'order_id' => $orderId,
                        'order_number' => $orderNumber,
                        'status' => 'failed',
                        'transaction_ref' => $payment['transaction_ref'],
                    ],
                ], 402);
            }

            $itemIns = $pdo->prepare(
                'INSERT INTO order_items
                    (order_id, product_id, offer_id, seller_id, product_title, seller_name, platform_name, region_name, unit_price, quantity, line_total)
                 VALUES (:oid, :pid, :offid, :sid, :ptitle, :sname, :plname, :rname, :uprice, :qty, :ltotal)'
            );
            $keyIns = $pdo->prepare(
                'INSERT INTO digital_keys (order_id, order_item_id, user_id, product_id, key_code, is_demo, is_revealed)
                 VALUES (:oid, :oiid, :uid, :pid, :kcode, 1, 0)'
            );
            $stockUpd = $pdo->prepare(
                'UPDATE product_offers SET stock_quantity = stock_quantity - :qty WHERE id = :oid'
            );
            $salesUpd = $pdo->prepare(
                'UPDATE products SET sales_count = sales_count + :qty WHERE id = :pid'
            );

            $generatedKeys = [];

            foreach ($cartRows as $row) {
                $qty = (int) $row['quantity'];
                $unitPrice = (float) $row['price'];
                $lineTotal = round($unitPrice * $qty, 2);

                $itemIns->execute([
                    ':oid' => $orderId,
                    ':pid' => (int) $row['product_id'],
                    ':offid' => (int) $row['offer_id'],
                    ':sid' => (int) $row['seller_id'],
                    ':ptitle' => (string) $row['product_title'],
                    ':sname' => (string) $row['seller_name'],
                    ':plname' => (string) $row['platform_name'],
                    ':rname' => (string) $row['region_name'],
                    ':uprice' => $unitPrice,
                    ':qty' => $qty,
                    ':ltotal' => $lineTotal,
                ]);
                $orderItemId = (int) $pdo->lastInsertId();

                for ($k = 0; $k < $qty; $k++) {
                    $demoCode = KeyGenerator::generateDemoKey();
                    $keyIns->execute([
                        ':oid' => $orderId,
                        ':oiid' => $orderItemId,
                        ':uid' => (int) $user['id'],
                        ':pid' => (int) $row['product_id'],
                        ':kcode' => $demoCode,
                    ]);
                    $generatedKeys[] = [
                        'product_title' => (string) $row['product_title'],
                        'platform_name' => (string) $row['platform_name'],
                        'key_code' => $demoCode,
                        'is_demo' => true,
                    ];
                }

                $stockUpd->execute([':qty' => $qty, ':oid' => (int) $row['offer_id']]);
                $salesUpd->execute([':qty' => $qty, ':pid' => (int) $row['product_id']]);
            }

            $clearCart = $pdo->prepare('DELETE FROM cart_items WHERE user_id = :uid');
            $clearCart->execute([':uid' => (int) $user['id']]);

            $pdo->commit();

            Response::ok([
                'order_id' => $orderId,
                'order_number' => $orderNumber,
                'status' => 'paid',
                'subtotal' => $subtotal,
                'service_fee' => $serviceFee,
                'total_amount' => $totalAmount,
                'transaction_ref' => $payment['transaction_ref'],
                'keys' => $generatedKeys,
            ], 201);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            error_log('Checkout error: ' . $e->getMessage());
            Response::error('Could not complete checkout transaction. Please try again.', 500);
        }
    }

    public static function listOrders(): never
    {
        $user = AuthMiddleware::requireAuth();
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'SELECT o.id, o.order_number, o.subtotal, o.service_fee, o.total_amount, o.status, o.created_at,
                    MAX(p.payment_method) AS payment_method,
                    MAX(p.transaction_ref) AS transaction_ref,
                    COUNT(DISTINCT oi.id) AS item_count,
                    COUNT(DISTINCT dk.id) AS key_count
             FROM orders o
             LEFT JOIN payments p ON p.order_id = o.id
             LEFT JOIN order_items oi ON oi.order_id = o.id
             LEFT JOIN digital_keys dk ON dk.order_id = o.id
             WHERE o.user_id = :uid
             GROUP BY o.id
             ORDER BY o.created_at DESC'
        );
        $stmt->execute([':uid' => (int) $user['id']]);
        $orders = array_map(static function (array $row): array {
            $row['id'] = (int) $row['id'];
            $row['subtotal'] = (float) $row['subtotal'];
            $row['service_fee'] = (float) $row['service_fee'];
            $row['total_amount'] = (float) $row['total_amount'];
            $row['item_count'] = (int) $row['item_count'];
            $row['key_count'] = (int) $row['key_count'];
            return $row;
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
        Response::ok($orders);
    }

    public static function showOrder(int $id): never
    {
        $user = AuthMiddleware::requireAuth();
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            'SELECT o.*, p.payment_method, p.transaction_ref, p.status AS payment_status, p.failure_reason
             FROM orders o
             LEFT JOIN payments p ON p.order_id = o.id
             WHERE o.id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $id]);
        $order = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$order) {
            Response::error('Order not found.', 404);
        }
        if ((int) $order['user_id'] !== (int) $user['id'] && $user['role'] !== 'admin') {
            Response::error('Forbidden: You do not have access to this order.', 403);
        }

        $itemsStmt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = :oid ORDER BY id ASC');
        $itemsStmt->execute([':oid' => $id]);

        $keysStmt = $pdo->prepare(
            'SELECT dk.id, dk.order_item_id, dk.key_code, dk.is_demo, dk.created_at,
                    p.title AS product_title, pl.name AS platform_name, p.drm_launcher
             FROM digital_keys dk
             INNER JOIN products p ON p.id = dk.product_id
             INNER JOIN platforms pl ON pl.id = p.platform_id
             WHERE dk.order_id = :oid
             ORDER BY dk.id ASC'
        );
        $keysStmt->execute([':oid' => $id]);

        $order['id'] = (int) $order['id'];
        $order['user_id'] = (int) $order['user_id'];
        $order['subtotal'] = (float) $order['subtotal'];
        $order['service_fee'] = (float) $order['service_fee'];
        $order['total_amount'] = (float) $order['total_amount'];

        $order['items'] = array_map(static function (array $it): array {
            $it['id'] = (int) $it['id'];
            $it['order_id'] = (int) $it['order_id'];
            $it['product_id'] = (int) $it['product_id'];
            $it['seller_id'] = (int) $it['seller_id'];
            $it['unit_price'] = (float) $it['unit_price'];
            $it['quantity'] = (int) $it['quantity'];
            $it['line_total'] = (float) $it['line_total'];
            return $it;
        }, $itemsStmt->fetchAll(PDO::FETCH_ASSOC));

        $order['keys'] = array_map(static function (array $k): array {
            $k['id'] = (int) $k['id'];
            $k['order_item_id'] = (int) $k['order_item_id'];
            $k['is_demo'] = (bool) $k['is_demo'];
            return $k;
        }, $keysStmt->fetchAll(PDO::FETCH_ASSOC));

        Response::ok($order);
    }
}
