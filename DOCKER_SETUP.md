# GameVault — Docker Development & Deployment Guide (PHP 8.2 + Apache + MySQL 8 + React)

This guide explains how to run the complete **GameVault** digital gaming marketplace on **macOS (Apple Silicon M1/M2/M3/M4 & Intel)**, Linux, or Windows using **Docker Desktop**.

Unlike the temporary Node.js/SQLite preview adapter (`server.ts`), this Docker stack executes the **canonical PHP 8.2+ REST API under Apache** connected via **PDO MySQL** to a real **MySQL 8.0** database.

---

## Architecture

| Service | Container Name | Stack | Exposed Port | Purpose |
|---|---|---|---|---|
| `mysql` | `gamevault-mysql` | MySQL 8.0 (`utf8mb4`) | `3306` | Relational database auto-initialized from `database/schema.sql` & `database/seed.sql` |
| `backend` | `gamevault-php-api` | PHP 8.2 + Apache (`pdo_mysql`, `opcache`, `mod_rewrite`, `mod_headers`) | `8000` → `80` | Canonical PHP REST API (`/api/*`) + uploaded cover serving (`/uploads/*`) |
| `frontend` | `gamevault-frontend` | Node 22 + React + TypeScript + Vite | `3000` → `3000` | Web UI proxying `/api` and `/uploads` directly to the PHP Apache container |

Persistent Docker volumes:
- `mysql_data`: Retains all MySQL tables, users, orders, and generated demo keys across restarts.
- `backend_uploads`: Retains admin-uploaded cover artwork in `/var/www/html/public/uploads`.
- `frontend_node_modules`: Isolates container dependencies from host `node_modules`.

---

## Prerequisites (MacBook)

1. Install **Docker Desktop for Mac** (Apple Silicon or Intel): https://www.docker.com/products/docker-desktop/
2. Open **Docker Desktop** and wait until the engine status shows **Running**.
3. Verify Docker Compose is available in Terminal:
   ```bash
   docker --version
   docker compose version
   ```

---

## Step 1: Configure Environment Variables

Copy the backend environment template and choose your local MySQL passwords:

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` in your editor and update the three password placeholders (keeping `DB_PASS` and `MYSQL_PASSWORD` identical):

```env
DB_NAME=gamevault
DB_USER=gamevault_user
DB_PASS=your_strong_local_password

MYSQL_DATABASE=gamevault
MYSQL_USER=gamevault_user
MYSQL_PASSWORD=your_strong_local_password
MYSQL_ROOT_PASSWORD=your_strong_root_password
```

> **Security note:** `backend/.env` is excluded by `.gitignore` and `.dockerignore` and must never be committed to Git.

---

## Step 2: Start All Services

From the project root directory, build and start MySQL 8, PHP 8.2 Apache, and the React frontend:

```bash
docker compose up -d --build
```

What happens automatically on first startup:
1. `mysql` initializes the `gamevault` database and runs `database/schema.sql` followed by `database/seed.sql` (22 products, 4 platforms, 4 regions, 6 sellers, 66 offers, banners, sections, and seeded demo accounts).
2. `backend` waits until MySQL passes its `mysqladmin ping` health check, then starts Apache with PHP 8.2 and verifies live PDO MySQL connectivity via `GET /api/health`.
3. `frontend` waits until `backend` is healthy, installs dependencies inside the container volume, and serves the React app on `http://localhost:3000`.

Check container health status:

```bash
docker compose ps
```

Wait until both `gamevault-mysql` and `gamevault-php-api` show `(healthy)`.

---

## Step 3: Access the Application

- **GameVault Frontend (React + Vite):** http://localhost:3000
- **PHP 8.2 REST API Health Check:** http://localhost:8000/api/health
- **Seeded Demo Accounts (from `database/seed.sql`):**
  - Customer: `alex@gamevault.demo` / `password`
  - Administrator: `admin@gamevault.demo` / `password`

*(Optional)* If you prefer running the React frontend directly on your MacBook instead of inside the `frontend` container:
```bash
docker compose up -d --build mysql backend
VITE_PHP_BACKEND_URL=http://localhost:8000 npm run dev:frontend
```

---

## Step 4: Run the Automated PHP + MySQL API Verification Script

Verify every endpoint against the live PHP 8.2 + Apache + MySQL 8 stack (including database connectivity, CORS, homepage, store filters, typo search, multi-seller offers, auth, cart, simulated checkout fail/pass, DEMO keys, profile spend calculation, and admin RBAC):

```bash
chmod +x scripts/test-api.sh
./scripts/test-api.sh
```

The script explicitly asserts `"engine": "php-8.2-pdo-mysql"` and `"database": "connected"` from `http://localhost:8000/api/health` so it can never accidentally pass against the Node/SQLite preview server.

---

## Managing & Stopping Services

- **View live logs:**
  ```bash
  docker compose logs -f backend
  docker compose logs -f mysql
  docker compose logs -f frontend
  ```
- **Stop all containers (preserving MySQL data):**
  ```bash
  docker compose down
  ```
- **Reset the database completely to fresh `schema.sql` + `seed.sql`:**
  ```bash
  docker compose down -v
  docker compose up -d --build
  ```
- **Open a MySQL 8 CLI shell inside the container:**
  ```bash
  docker compose exec mysql mysql -u gamevault_user -p gamevault
  ```

---

## Troubleshooting on macOS

- **Port `3306`, `8000`, or `3000` already in use:** Stop any local MySQL/MAMP/XAMPP/Vite process using that port, or change the left-hand host port mapping in `docker-compose.yml` (for example, `"3307:3306"` or `"8080:80"`).
- **`mysql` restarts on first boot:** Make sure you copied `backend/.env.example` to `backend/.env` and filled in `DB_PASS`, `MYSQL_PASSWORD`, and `MYSQL_ROOT_PASSWORD`, then reset with `docker compose down -v && docker compose up -d --build`.
- **Schema/seed changes not appearing:** MySQL only executes `/docker-entrypoint-initdb.d/*.sql` on an empty volume. Run `docker compose down -v && docker compose up -d --build` to re-initialize from `database/schema.sql` and `database/seed.sql`.
- **Fixing UTF-8 encoding (`â€”` / `Â·` / `â‚¬`) in an existing MySQL volume without wiping data:** If your `mysql_data` volume was created before `database/mysql-utf8mb4.cnf` was added, rebuild/restart the containers (`docker compose up -d --build`) and run the idempotent repair migration:
  ```bash
  docker compose exec -T mysql mysql --default-character-set=utf8mb4 -u root -p gamevault < database/fix_utf8mb4_encoding.sql
  ```
