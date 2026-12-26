<?php
declare(strict_types=1);

namespace GameVault\Routes;

use GameVault\Config\Database;
use GameVault\Controllers\AdminController;
use GameVault\Controllers\AuthController;
use GameVault\Controllers\CartController;
use GameVault\Controllers\CheckoutController;
use GameVault\Controllers\HomepageController;
use GameVault\Controllers\ProductController;
use GameVault\Controllers\UserController;
use GameVault\Utils\Response;

final class ApiRouter
{
    public static function dispatch(string $method, string $path): never
    {
        $cleanPath = '/' . trim($path, '/');

        // Health check (verifies live MySQL PDO connection & UTF-8 session charset)
        if ($method === 'GET' && $cleanPath === '/api/health') {
            $pdo = Database::connection();
            $charsetRow = $pdo->query(
                'SELECT @@character_set_client AS client,
                        @@character_set_connection AS connection,
                        @@character_set_results AS results,
                        @@collation_connection AS collation'
            )->fetch(\PDO::FETCH_ASSOC);
            Response::ok([
                'status' => 'ok',
                'engine' => 'php-8.2-pdo-mysql',
                'php_version' => PHP_VERSION,
                'database' => 'connected',
                'charset' => $charsetRow ?: null,
            ]);
        }

        // Authentication
        if ($method === 'POST' && $cleanPath === '/api/auth/register') AuthController::register();
        if ($method === 'POST' && $cleanPath === '/api/auth/login') AuthController::login();
        if ($method === 'POST' && $cleanPath === '/api/auth/logout') AuthController::logout();
        if ($method === 'GET'  && $cleanPath === '/api/auth/me') AuthController::me();
        if ($method === 'GET'  && $cleanPath === '/api/auth/admin-status') AuthController::adminBootstrapStatus();
        if ($method === 'POST' && $cleanPath === '/api/auth/claim-admin') AuthController::claimAdmin();

        // Homepage (distinct dynamic backend endpoints)
        if ($method === 'GET' && $cleanPath === '/api/homepage/banner') HomepageController::banner();
        if ($method === 'GET' && $cleanPath === '/api/homepage/sections') HomepageController::sections();
        if ($method === 'GET' && $cleanPath === '/api/homepage/bestsellers') HomepageController::bestsellers();
        if ($method === 'GET' && $cleanPath === '/api/homepage/deals') HomepageController::deals();
        if ($method === 'GET' && $cleanPath === '/api/homepage/recent') HomepageController::recent();

        // Products, Search & Offers
        if ($method === 'GET' && $cleanPath === '/api/products') ProductController::index();
        if ($method === 'GET' && $cleanPath === '/api/products/search') ProductController::search();
        if ($method === 'GET' && $cleanPath === '/api/products/filters') ProductController::filters();
        if ($method === 'GET' && preg_match('#^/api/products/(\d+)/offers$#', $cleanPath, $m)) {
            ProductController::offers((int) $m[1]);
        }
        if ($method === 'GET' && preg_match('#^/api/products/(\d+)$#', $cleanPath, $m)) {
            ProductController::show((int) $m[1]);
        }

        // Shopping Cart
        if ($method === 'GET'  && $cleanPath === '/api/cart') CartController::index();
        if ($method === 'POST' && $cleanPath === '/api/cart') CartController::add();
        if ($method === 'POST' && $cleanPath === '/api/cart/merge') CartController::merge();
        if ($method === 'PUT'  && preg_match('#^/api/cart/(\d+)$#', $cleanPath, $m)) {
            CartController::update((int) $m[1]);
        }
        if ($method === 'DELETE' && preg_match('#^/api/cart/(\d+)$#', $cleanPath, $m)) {
            CartController::remove((int) $m[1]);
        }

        // Checkout & Orders
        if ($method === 'POST' && $cleanPath === '/api/checkout') CheckoutController::checkout();
        if ($method === 'GET'  && $cleanPath === '/api/orders') CheckoutController::listOrders();
        if ($method === 'GET'  && preg_match('#^/api/orders/(\d+)$#', $cleanPath, $m)) {
            CheckoutController::showOrder((int) $m[1]);
        }

        // User Profile & Digital Keys
        if ($method === 'GET' && $cleanPath === '/api/user/profile') UserController::profile();
        if ($method === 'PUT' && $cleanPath === '/api/user/profile') UserController::updateProfile();
        if ($method === 'GET' && $cleanPath === '/api/user/keys') UserController::keys();

        // Admin Dashboard (RBAC Protected)
        if ($method === 'GET'    && $cleanPath === '/api/admin/overview') AdminController::overview();
        if ($method === 'GET'    && $cleanPath === '/api/admin/products') AdminController::listProducts();
        if ($method === 'POST'   && $cleanPath === '/api/admin/products') AdminController::createProduct();
        if ($method === 'PUT'    && preg_match('#^/api/admin/products/(\d+)$#', $cleanPath, $m)) AdminController::updateProduct((int) $m[1]);
        if ($method === 'DELETE' && preg_match('#^/api/admin/products/(\d+)$#', $cleanPath, $m)) AdminController::deleteProduct((int) $m[1]);
        if ($method === 'POST'   && $cleanPath === '/api/admin/upload') AdminController::uploadImage();

        if ($method === 'GET'  && $cleanPath === '/api/admin/sellers') AdminController::listSellers();
        if ($method === 'POST' && $cleanPath === '/api/admin/sellers') AdminController::createSeller();
        if ($method === 'PUT'  && preg_match('#^/api/admin/sellers/(\d+)$#', $cleanPath, $m)) AdminController::updateSeller((int) $m[1]);

        if ($method === 'GET'    && $cleanPath === '/api/admin/offers') AdminController::listOffers();
        if ($method === 'POST'   && $cleanPath === '/api/admin/offers') AdminController::createOffer();
        if ($method === 'PUT'    && preg_match('#^/api/admin/offers/(\d+)$#', $cleanPath, $m)) AdminController::updateOffer((int) $m[1]);
        if ($method === 'DELETE' && preg_match('#^/api/admin/offers/(\d+)$#', $cleanPath, $m)) AdminController::deleteOffer((int) $m[1]);

        if ($method === 'GET' && $cleanPath === '/api/admin/orders') AdminController::listOrders();
        if ($method === 'GET' && $cleanPath === '/api/admin/users') AdminController::listUsers();
        if ($method === 'GET' && $cleanPath === '/api/admin/homepage') AdminController::listHomepageConfig();
        if ($method === 'PUT' && preg_match('#^/api/admin/banners/(\d+)$#', $cleanPath, $m)) AdminController::updateBanner((int) $m[1]);
        if ($method === 'PUT' && preg_match('#^/api/admin/sections/(\d+)$#', $cleanPath, $m)) AdminController::updateSection((int) $m[1]);

        Response::error('API endpoint not found.', 404);
    }
}
