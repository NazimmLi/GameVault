#!/usr/bin/env bash
# ==============================================================================
# GameVault — End-to-End Integration Test Suite for PHP 8.2+ & MySQL 8 REST API
#
# Verifies the ACTUAL PHP + Apache + PDO MySQL 8 backend running in Docker
# (or locally on Apache/PHP). Fails immediately if pointed at the Node/SQLite
# preview adapter.
#
# Usage:
#   chmod +x scripts/test-api.sh
#   ./scripts/test-api.sh
#   API_BASE=http://localhost:8000 ./scripts/test-api.sh
# ==============================================================================

set -euo pipefail

API_BASE="${API_BASE:-http://localhost:8000}"
CORS_TEST_ORIGIN="${CORS_TEST_ORIGIN:-http://localhost:3000}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@gamevault.demo}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-password}"

if ! command -v curl >/dev/null 2>&1; then
  echo "ERROR: curl is required to run this script." >&2
  exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "ERROR: python3 is required for JSON assertions (pre-installed on macOS/Linux)." >&2
  exit 1
fi

PASS_COUNT=0
FAIL_COUNT=0
LAST_STATUS=""
LAST_BODY=""
LAST_HEADERS=""

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

pass() {
  PASS_COUNT=$((PASS_COUNT + 1))
  printf "  [PASS] %s\n" "$1"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  printf "  [FAIL] %s\n" "$1" >&2
  if [[ -n "$LAST_STATUS" ]]; then
    printf "         HTTP %s | Body: %s\n" "$LAST_STATUS" "${LAST_BODY:0:300}" >&2
  fi
  exit 1
}

# request METHOD PATH [JSON_BODY] [BEARER_TOKEN] [ORIGIN_HEADER]
request() {
  local method="$1"
  local path="$2"
  local body="${3:-}"
  local token="${4:-}"
  local origin="${5:-}"

  local header_file="$TMP_DIR/headers.txt"
  local body_file="$TMP_DIR/body.txt"

  local -a args=(
    -sS
    -X "$method"
    -D "$header_file"
    -o "$body_file"
    -w "%{http_code}"
    -H "Accept: application/json"
  )

  if [[ -n "$body" ]]; then
    args+=(-H "Content-Type: application/json" --data "$body")
  fi
  if [[ -n "$token" ]]; then
    args+=(-H "Authorization: Bearer $token")
  fi
  if [[ -n "$origin" ]]; then
    args+=(-H "Origin: $origin")
  fi

  LAST_STATUS="$(curl "${args[@]}" "${API_BASE}${path}")"
  LAST_BODY="$(cat "$body_file")"
  LAST_HEADERS="$(cat "$header_file")"
}

# json_eval PYTHON_EXPRESSION -> evaluates against parsed LAST_BODY as `d`
json_eval() {
  python3 -c "import json, sys; d = json.loads(sys.stdin.read()); print($1)" <<< "$LAST_BODY"
}

json_assert() {
  local expr="$1"
  local desc="$2"
  if python3 -c "import json, sys; d = json.loads(sys.stdin.read()); assert ($expr)" <<< "$LAST_BODY" 2>/dev/null; then
    pass "$desc"
  else
    fail "$desc"
  fi
}

assert_status() {
  local expected="$1"
  local desc="$2"
  if [[ "$LAST_STATUS" == "$expected" ]]; then
    pass "$desc (HTTP $expected)"
  else
    fail "$desc (expected HTTP $expected, got HTTP $LAST_STATUS)"
  fi
}

echo "=============================================================================="
echo " GameVault PHP 8.2+ / Apache / MySQL 8 API Integration Test"
echo " Target: ${API_BASE}"
echo "=============================================================================="

# ------------------------------------------------------------------------------
# 1. Database Connection & PHP Engine Verification + CORS Preflight
# ------------------------------------------------------------------------------
echo ""
echo "[1/9] Database Connection, PHP Engine & CORS"
request GET "/api/health" "" "" "$CORS_TEST_ORIGIN"
assert_status 200 "GET /api/health responds"
json_assert "d['success'] is True and d['data']['engine'] == 'php-8.2-pdo-mysql'" \
  "Confirmed real PHP 8.2 PDO MySQL engine (not Node/SQLite)"
json_assert "d['data'].get('database') == 'connected'" \
  "Confirmed live MySQL 8 database connectivity"
json_assert "(d['data'].get('charset') or {}).get('connection') == 'utf8mb4' and (d['data'].get('charset') or {}).get('results') == 'utf8mb4'" \
  "Confirmed MySQL PDO session charset is utf8mb4"

if grep -iq "Content-Type: application/json; charset=utf-8" <<< "$LAST_HEADERS"; then
  pass "PHP API sends Content-Type: application/json; charset=utf-8"
else
  fail "Missing UTF-8 charset in Content-Type response header"
fi

if grep -iq "Access-Control-Allow-Origin: ${CORS_TEST_ORIGIN}" <<< "$LAST_HEADERS"; then
  pass "CORS Access-Control-Allow-Origin matches ${CORS_TEST_ORIGIN}"
else
  fail "Missing expected CORS header for ${CORS_TEST_ORIGIN}"
fi

# ------------------------------------------------------------------------------
# 2. Homepage Dynamic Endpoints & UTF-8 Encoding Verification
# ------------------------------------------------------------------------------
echo ""
echo "[2/9] Homepage Dynamic Endpoints & UTF-8 Encoding"
request GET "/api/homepage/banner"
assert_status 200 "GET /api/homepage/banner"
json_assert "d['data']['primary'] is not None and len(d['data']['primary']['title']) > 5" \
  "Hero banner loaded from MySQL banners table"
json_assert "'\u2014' in d['data']['primary']['title'] and '\u00e2\u20ac' not in d['data']['primary']['title']" \
  "Hero banner title preserves UTF-8 em-dash (—) without mojibake"
json_assert "'\u00b7' in (d['data']['primary'].get('highlight_text') or '') and '\u00c2\u00b7' not in (d['data']['primary'].get('highlight_text') or '')" \
  "Hero banner highlight preserves UTF-8 middle dot (·) without mojibake"

request GET "/api/homepage/sections"
assert_status 200 "GET /api/homepage/sections"
json_assert "len(d['data']) >= 4" "Homepage sections loaded from MySQL"

request GET "/api/homepage/bestsellers"
assert_status 200 "GET /api/homepage/bestsellers"
json_assert "len(d['data']) >= 4 and d['data'][0]['lowest_price'] > 0" "Best sellers hydrated with offer pricing"
json_assert "all('\u00e2\u20ac' not in p['title'] and '\u00c2\u00b7' not in p['title'] and '\u00e2\u201a\u00ac' not in p['title'] for p in d['data'])" \
  "Best sellers product titles contain clean UTF-8 without mojibake"

request GET "/api/homepage/deals"
assert_status 200 "GET /api/homepage/deals"
json_assert "len(d['data']) >= 1 and d['data'][0]['discount_percent'] > 0" "Special deals include calculated discount"

request GET "/api/homepage/recent"
assert_status 200 "GET /api/homepage/recent"
json_assert "len(d['data']) >= 1" "Recently added products returned"

# ------------------------------------------------------------------------------
# 3. Store Catalog, Filters, Sorting, Pagination & Typo-Tolerant Search
# ------------------------------------------------------------------------------
echo ""
echo "[3/9] Product Listing, Filtering, Sorting, Pagination & Search"
request GET "/api/products/filters"
assert_status 200 "GET /api/products/filters"
json_assert "len(d['data']['platforms']) == 4 and len(d['data']['regions']) == 4" \
  "4 platforms and 4 regions returned"

request GET "/api/products?page=1&limit=12&sort=price_asc"
assert_status 200 "GET /api/products (page 1, price_asc)"
json_assert "len(d['data']) == 12 and d['meta']['pagination']['total'] >= 22" \
  "Pagination returns 12 items on page 1 out of 22+ products"
json_assert "d['data'][0]['lowest_price'] <= d['data'][-1]['lowest_price']" \
  "Results sorted ascending by lowest seller price"

request GET "/api/products?platform=playstation&region=EU&min_price=15&max_price=60&available=true"
assert_status 200 "GET /api/products multi-filter (PlayStation + EU + price range)"
json_assert "all(p['platform_slug'] == 'playstation' and p['region_code'] == 'EU' for p in d['data'])" \
  "All filtered items satisfy platform & region predicates"

request GET "/api/products?q=cyberpunk"
assert_status 200 "GET /api/products?q=cyberpunk (PDO native prepared parameters)"
json_assert "len(d['data']) >= 1" "Catalog query with :q_title/:q_pub executes cleanly on MySQL 8 PDO"

request GET "/api/products/search?q=cyberpnk"
assert_status 200 "GET /api/products/search?q=cyberpnk (single-word typo)"
json_assert "len(d['data']) >= 1" "Typo search matches Cyberpunk"

request GET "/api/products/search?q=eldn%20rng"
assert_status 200 "GET /api/products/search?q=eldn%20rng (multi-word typo)"
json_assert "len(d['data']) >= 1" "Multi-word typo search matches Elden Ring"

request GET "/api/products/search?q=zzzzqxwy999"
assert_status 200 "GET /api/products/search nonsense query"
json_assert "len(d['data']) == 0" "Unmatched query cleanly returns empty array"

# ------------------------------------------------------------------------------
# 4. Product Details & Multi-Seller Offer Comparison
# ------------------------------------------------------------------------------
echo ""
echo "[4/9] Product Details & Multi-Seller Offers"
request GET "/api/products/1"
assert_status 200 "GET /api/products/1"
json_assert "d['data']['id'] == 1 and len(d['data']['offers']) >= 3" \
  "Product 1 includes 3+ multi-seller offers"

request GET "/api/products/1/offers"
assert_status 200 "GET /api/products/1/offers"
json_assert "len(d['data']) >= 3 and d['data'][0]['price'] <= d['data'][1]['price']" \
  "Seller offers sorted by ascending price"

OFFER_1_ID="$(json_eval "d['data'][0]['id']")"
OFFER_1_STOCK_BEFORE="$(json_eval "d['data'][0]['stock_quantity']")"
OFFER_2_ID="$(json_eval "d['data'][1]['id']")"

request GET "/api/products/999999"
assert_status 404 "GET /api/products/999999 returns 404"

# ------------------------------------------------------------------------------
# 5. Registration & Authentication
# ------------------------------------------------------------------------------
echo ""
echo "[5/9] Registration & Authentication"
UNIQUE_TAG="$(date +%s)-$RANDOM"
TEST_EMAIL="docker-qa-${UNIQUE_TAG}@gamevault.test"
OTHER_EMAIL="docker-qa-other-${UNIQUE_TAG}@gamevault.test"

request POST "/api/auth/register" '{"full_name":"A","email":"not-an-email","password":"123"}'
assert_status 422 "Invalid registration rejected with 422"

request POST "/api/auth/register" \
  "{\"full_name\":\"Docker QA Buyer\",\"email\":\"${TEST_EMAIL}\",\"password\":\"SecurePass123!\",\"confirm_password\":\"SecurePass123!\"}"
assert_status 201 "Customer registration succeeds"
json_assert "d['data']['user']['role'] == 'customer' and len(d['data']['token']) >= 32" \
  "Customer role assigned and Bearer token issued"
USER_TOKEN="$(json_eval "d['data']['token']")"

request POST "/api/auth/register" \
  "{\"full_name\":\"Duplicate Buyer\",\"email\":\"${TEST_EMAIL}\",\"password\":\"SecurePass123!\"}"
assert_status 409 "Duplicate email registration rejected with 409"

request POST "/api/auth/login" \
  "{\"email\":\"${TEST_EMAIL}\",\"password\":\"WrongPassword!\"}"
assert_status 401 "Wrong password login rejected with 401"

request POST "/api/auth/login" \
  "{\"email\":\"${TEST_EMAIL}\",\"password\":\"SecurePass123!\"}"
assert_status 200 "Valid customer login succeeds"
USER_TOKEN="$(json_eval "d['data']['token']")"

request GET "/api/auth/me" "" "$USER_TOKEN"
assert_status 200 "GET /api/auth/me validates Bearer token under Apache"
json_assert "d['data']['user']['email'] == '${TEST_EMAIL}'" "Authenticated user profile matches"

# ------------------------------------------------------------------------------
# 6. Cart Operations (Add, Merge, Update Quantity, Remove)
# ------------------------------------------------------------------------------
echo ""
echo "[6/9] Shopping Cart Operations"
request POST "/api/cart/merge" "{\"items\":[{\"offer_id\":${OFFER_1_ID},\"quantity\":1}]}" "$USER_TOKEN"
assert_status 200 "POST /api/cart/merge merges guest offer"
json_assert "d['data']['item_count'] == 1" "Cart count is 1 after merge"

request POST "/api/cart" "{\"offer_id\":${OFFER_2_ID},\"quantity\":1}" "$USER_TOKEN"
assert_status 201 "POST /api/cart adds distinct seller offer"
json_assert "len(d['data']['items']) == 2 and d['data']['item_count'] == 2" \
  "Two distinct seller offers stored as separate cart lines"

CART_ITEM_1_ID="$(json_eval "[i['id'] for i in d['data']['items'] if i['offer_id'] == ${OFFER_1_ID}][0]")"
CART_ITEM_2_ID="$(json_eval "[i['id'] for i in d['data']['items'] if i['offer_id'] == ${OFFER_2_ID}][0]")"

request PUT "/api/cart/${CART_ITEM_1_ID}" '{"quantity":3}' "$USER_TOKEN"
assert_status 200 "PUT /api/cart/{id} updates quantity to 3"
json_assert "d['data']['item_count'] == 4" "Cart count updated to 4"

request DELETE "/api/cart/${CART_ITEM_2_ID}" "" "$USER_TOKEN"
assert_status 200 "DELETE /api/cart/{id} removes second offer"
json_assert "len(d['data']['items']) == 1 and d['data']['item_count'] == 3" \
  "Cart holds 3 keys of offer 1"

# ------------------------------------------------------------------------------
# 7. Checkout & Simulated Payments (Failure + Success)
# ------------------------------------------------------------------------------
echo ""
echo "[7/9] Checkout & Simulated Payments"
request POST "/api/checkout" \
  "{\"customer_name\":\"Docker QA Buyer\",\"customer_email\":\"${TEST_EMAIL}\",\"billing_country\":\"European Union\",\"payment_method\":\"simulated_card\",\"simulate_failure\":true}" \
  "$USER_TOKEN"
assert_status 402 "Simulated declined payment returns HTTP 402"
json_assert "d['success'] is False and d['data']['status'] == 'failed'" \
  "Failed attempt recorded with status=failed"

request GET "/api/cart" "" "$USER_TOKEN"
assert_status 200 "GET /api/cart after failed payment"
json_assert "d['data']['item_count'] == 3" "Cart items preserved after simulated decline"

request POST "/api/checkout" \
  "{\"customer_name\":\"Docker QA Buyer\",\"customer_email\":\"${TEST_EMAIL}\",\"billing_country\":\"European Union\",\"payment_method\":\"simulated_card\",\"simulate_failure\":false}" \
  "$USER_TOKEN"
assert_status 201 "Simulated successful checkout creates order"
json_assert "d['data']['status'] == 'paid' and len(d['data']['keys']) == 3" \
  "Order marked paid with 3 generated keys"
json_assert "all(k['key_code'].startswith('DEMO-') and k['is_demo'] is True for k in d['data']['keys'])" \
  "All issued keys use clearly marked DEMO-XXXX-XXXX-XXXX format"

ORDER_ID="$(json_eval "d['data']['order_id']")"
ORDER_TOTAL="$(json_eval "d['data']['total_amount']")"

request GET "/api/products/1/offers"
assert_status 200 "Verify offer stock decremented after purchase"
json_assert "d['data'][0]['stock_quantity'] == ${OFFER_1_STOCK_BEFORE} - 3" \
  "MySQL transactional checkout decremented offer stock by 3"

# ------------------------------------------------------------------------------
# 8. Order History, Digital Keys, Profile Stats & Ownership Isolation
# ------------------------------------------------------------------------------
echo ""
echo "[8/9] Order History, Keys, Profile Stats & Cross-User Isolation"
request GET "/api/orders" "" "$USER_TOKEN"
assert_status 200 "GET /api/orders"
json_assert "len(d['data']) == 2" "Order history contains both failed attempt and paid order"

request GET "/api/orders/${ORDER_ID}" "" "$USER_TOKEN"
assert_status 200 "GET /api/orders/{id} returns itemized receipt and keys"
json_assert "len(d['data']['items']) == 1 and len(d['data']['keys']) == 3" \
  "Receipt includes 1 line item and 3 DEMO keys"

request GET "/api/user/keys" "" "$USER_TOKEN"
assert_status 200 "GET /api/user/keys"
json_assert "len(d['data']) == 3" "User key vault lists all 3 DEMO keys"

request GET "/api/user/profile" "" "$USER_TOKEN"
assert_status 200 "GET /api/user/profile"
json_assert "d['data']['stats']['paid_orders'] == 1 and d['data']['stats']['total_keys'] == 3 and abs(d['data']['stats']['total_spent'] - float('${ORDER_TOTAL}')) < 0.02" \
  "Profile total_spent matches exact order total (no cartesian join multiplication)"

# Register second customer and verify they cannot inspect first customer's order
request POST "/api/auth/register" \
  "{\"full_name\":\"Other Customer\",\"email\":\"${OTHER_EMAIL}\",\"password\":\"SecurePass123!\"}"
assert_status 201 "Second test customer registered"
OTHER_TOKEN="$(json_eval "d['data']['token']")"

request GET "/api/orders/${ORDER_ID}" "" "$OTHER_TOKEN"
assert_status 403 "Cross-user order inspection blocked with HTTP 403"

# ------------------------------------------------------------------------------
# 9. Admin Authorization, CRUD & Session Logout
# ------------------------------------------------------------------------------
echo ""
echo "[9/9] Admin RBAC, CRUD Operations & Logout"
request GET "/api/admin/overview" "" "$USER_TOKEN"
assert_status 403 "Standard customer blocked from /api/admin/overview (403)"

request POST "/api/auth/login" \
  "{\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}"
assert_status 200 "Seeded administrator login succeeds (${ADMIN_EMAIL})"
json_assert "d['data']['user']['role'] == 'admin'" "Admin role confirmed"
ADMIN_TOKEN="$(json_eval "d['data']['token']")"

request GET "/api/admin/overview" "" "$ADMIN_TOKEN"
assert_status 200 "GET /api/admin/overview authorized for admin"
json_assert "d['data']['total_products'] >= 22 and d['data']['total_revenue'] >= float('${ORDER_TOTAL}')" \
  "Admin KPI overview reflects seeded products and live paid revenue"

request GET "/api/admin/products" "" "$ADMIN_TOKEN"
assert_status 200 "GET /api/admin/products"
json_assert "isinstance(d['data'][0]['lowest_price'], (int, float))" \
  "Admin product rows return hydrated numeric prices"

request DELETE "/api/admin/products/1" "" "$ADMIN_TOKEN"
assert_status 409 "Deleting purchased product safely returns HTTP 409 (FK protection)"

# Create -> Update -> Delete temporary product to leave database tidy
request POST "/api/admin/products" \
  '{"title":"Docker QA Temp Title","description":"Temporary product created by scripts/test-api.sh and cleaned up immediately.","category_id":1,"platform_id":1,"region_id":1}' \
  "$ADMIN_TOKEN"
assert_status 201 "POST /api/admin/products creates product in MySQL"
TEMP_PROD_ID="$(json_eval "d['data']['id']")"

request PUT "/api/admin/products/${TEMP_PROD_ID}" \
  '{"title":"Docker QA Temp Title Updated","description":"Updated temporary product description during integration verification.","category_id":1,"platform_id":1,"region_id":1,"is_active":true}' \
  "$ADMIN_TOKEN"
assert_status 200 "PUT /api/admin/products/{id} updates product"
json_assert "d['data']['title'] == 'Docker QA Temp Title Updated'" "Product update persisted in MySQL"

request DELETE "/api/admin/products/${TEMP_PROD_ID}" "" "$ADMIN_TOKEN"
assert_status 200 "DELETE /api/admin/products/{id} removes unpurchased test product"

request GET "/api/orders/${ORDER_ID}" "" "$ADMIN_TOKEN"
assert_status 200 "Admin can inspect customer order receipt"

request GET "/api/admin/homepage" "" "$ADMIN_TOKEN"
assert_status 200 "GET /api/admin/homepage returns banners and sections"

request POST "/api/auth/logout" "" "$USER_TOKEN"
assert_status 200 "POST /api/auth/logout revokes customer session"

request GET "/api/auth/me" "" "$USER_TOKEN"
assert_status 401 "Revoked session token rejected with HTTP 401"

echo ""
echo "=============================================================================="
echo " ALL ${PASS_COUNT} PHP 8.2+ & MYSQL 8 API CHECKS PASSED!"
echo "=============================================================================="
