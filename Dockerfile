# ==============================================================================
# GameVault — PHP 8.2+ & Apache REST API Container
# Multi-architecture ready (Apple Silicon arm64 & Intel/AMD amd64)
# ==============================================================================
FROM php:8.2-apache

# Install curl (for container health checks) and compile PDO MySQL + OPcache
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl ca-certificates \
    && docker-php-ext-install -j"$(nproc)" pdo pdo_mysql opcache \
    && update-ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Enable Apache modules required for REST routing, Authorization headers, and CORS
RUN a2enmod rewrite headers

# Configure Apache DocumentRoot to /var/www/html/public and forward Authorization headers
RUN cat <<'EOF' > /etc/apache2/sites-available/000-default.conf
<VirtualHost *:80>
    ServerName localhost
    DocumentRoot /var/www/html/public
    AddDefaultCharset UTF-8

    # Restrict direct web access to internal backend directories
    <Directory /var/www/html>
        Require all denied
    </Directory>

    <Directory /var/www/html/public>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
        CGIPassAuth On
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/error.log
    CustomLog ${APACHE_LOG_DIR}/access.log combined
</VirtualHost>
EOF

# Harden Apache server banner and PHP runtime settings
RUN printf "ServerName localhost\nServerTokens Prod\nServerSignature Off\n" \
        > /etc/apache2/conf-available/security-hardening.conf \
    && a2enconf security-hardening \
    && cat <<'EOF' > /usr/local/etc/php/conf.d/gamevault.ini
default_charset = "UTF-8"
date.timezone = UTC
display_errors = Off
log_errors = On
error_log = /proc/self/fd/2
upload_max_filesize = 4M
post_max_size = 6M
memory_limit = 256M
expose_php = Off
EOF

WORKDIR /var/www/html

# Copy PHP backend source code
COPY backend/ /var/www/html/

# Ensure uploads directory exists and is writable by Apache (www-data)
RUN mkdir -p /var/www/html/public/uploads \
    && chown -R www-data:www-data /var/www/html/public/uploads \
    && chmod 755 /var/www/html/public/uploads

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=5 \
    CMD curl -fsS http://127.0.0.1/api/health || exit 1

CMD ["apache2-foreground"]
