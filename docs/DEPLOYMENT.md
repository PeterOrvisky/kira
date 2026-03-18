# Deployment Guide

## Prerequisites

- Docker and Docker Compose
- Server running Linux (Ubuntu 20.04+)
- 2GB+ RAM minimum
- 10GB+ disk space
- Domain name (for SSL)

## Pre-Deployment Checklist

- [ ] Environment variables configured
- [ ] SSL certificates obtained
- [ ] Database backups enabled
- [ ] Monitoring configured
- [ ] Firewall rules set
- [ ] Nginx configuration prepared
- [ ] Health checks defined

## Environment Setup

### 1. Server Configuration

```bash
# SSH into server
ssh user@your-server.com

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Create app directory
sudo mkdir -p /app/kira
sudo chown $USER:$USER /app/kira
```

### 2. Clone Repository

```bash
cd /app/kira
git clone https://github.com/your-org/kira.git .
```

### 3. Environment Configuration

```bash
# Copy environment template
cp .env.example .env

# Edit with production values
nano .env
```

Update following values:

```env
NODE_ENV=production
DB_PASSWORD=<strong-password>
JWT_SECRET=<32-char-random-string>
SESSION_SECRET=<32-char-random-string>
FRONTEND_URL=https://your-domain.com
API_URL=https://api.your-domain.com
EMAIL_USER=<your-email>
EMAIL_PASSWORD=<app-password>
RECAPTCHA_SITE_KEY=<your-key>
RECAPTCHA_SECRET_KEY=<your-secret>
```

## Docker Deployment

### Development

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production

```bash
# Build images
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build

# Start services
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Database Initialization

```bash
# Run migrations
docker-compose exec backend npm run migrate

# Seed initial data (optional)
docker-compose exec backend npm run seed
```

## Nginx Configuration

Create `/app/kira/nginx.conf`:

```nginx
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /var/run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for"';

    access_log /var/log/nginx/access.log main;

    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;
    client_max_body_size 20M;

    gzip on;
    gzip_vary on;
    gzip_min_length 1000;
    gzip_types text/plain text/css text/xml text/javascript 
               application/x-javascript application/xml+rss;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=auth:10m rate=5r/m;
    limit_req_zone $binary_remote_addr zone=api:10m rate=100r/m;

    server {
        listen 80;
        server_name your-domain.com www.your-domain.com;

        # Redirect to HTTPS
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name your-domain.com www.your-domain.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;
        ssl_prefer_server_ciphers on;

        # Security headers
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header X-Frame-Options "DENY" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;

        # Frontend
        location / {
            proxy_pass http://frontend:3000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # API
        location /api/ {
            limit_req zone=api burst=50 nodelay;
            proxy_pass http://backend:3000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Auth rate limiting
        location /api/auth/ {
            limit_req zone=auth burst=10 nodelay;
            proxy_pass http://backend:3000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Health check
        location /health {
            proxy_pass http://backend:3000;
            access_log off;
        }

        # Deny access to sensitive files
        location ~ /\. {
            deny all;
            access_log off;
            log_not_found off;
        }
    }
}
```

## SSL Certificate Setup

### Using Let's Encrypt

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Generate certificate
sudo certbot certonly --standalone -d your-domain.com -d www.your-domain.com

# Copy to nginx directory
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem /app/kira/ssl/cert.pem
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem /app/kira/ssl/key.pem

# Auto-renewal (cron job)
sudo certbot renew --quiet # Run daily via cron
```

## Monitoring & Logging

### Health Checks

```bash
# Check backend
curl http://localhost:3000/health

# Check frontend
curl http://localhost:5173

# Check database
docker-compose exec db psql -U $DB_USER -d $DB_NAME -c "SELECT 1"
```

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f db

# Time-limited
docker-compose logs --tail=100 -f

# Nginx logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

## Backup & Recovery

### Database Backup

```bash
# Manual backup
docker-compose exec db pg_dump -U $DB_USER $DB_NAME > backup_$(date +%Y%m%d_%H%M%S).sql

# Automated backup (cron)
#!/bin/bash
BACKUP_DIR="/backups/kira"
mkdir -p $BACKUP_DIR
docker-compose -f /app/kira/docker-compose.yml exec -T db \
  pg_dump -U $DB_USER $DB_NAME > \
  $BACKUP_DIR/backup_$(date +%Y%m%d_%H%M%S).sql
# Keep only last 30 days
find $BACKUP_DIR -name "backup_*.sql" -mtime +30 -delete
```

Add to crontab:
```
0 2 * * * /app/kira/backup.sh
```

### Database Recovery

```bash
# Restore from backup
docker-compose exec -T db psql -U $DB_USER $DB_NAME < backup_timestamp.sql
```

### File Backups

```bash
# Backup uploaded files
tar -czf uploads_backup_$(date +%Y%m%d).tar.gz /app/kira/backend/uploads/
```

## Scaling

### Horizontal Scaling

```yaml
# docker-compose.yml - add load balancer
services:
  backend:
    deploy:
      replicas: 3  # Run 3 instances
    environment:
      NODE_ENV: production
```

### Performance Tuning

```env
# Database connection pooling
DB_POOL_MIN=5
DB_POOL_MAX=20

# Cache configuration
REDIS_URL=redis://cache:6379
CACHE_TTL=3600

# Worker threads
WORKER_THREADS=4
```

## Monitoring with Sentry (Error Tracking)

```bash
# Update .env
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id

# Restart services
docker-compose restart backend
```

## Zero-Downtime Deployment

```bash
# Build new image
docker-compose build

# Start new containers
docker-compose up -d

# Stop old containers (with grace period)
docker-compose stop

# Docker Compose handles graceful shutdown
```

## Troubleshooting

### Services won't start

```bash
# Check logs
docker-compose logs

# Verify .env file
env | grep DB_
env | grep JWT_

# Rebuild images
docker-compose build --no-cache
```

### Database connection timeout

```bash
# Check database container
docker-compose logs db

# Verify network
docker network inspect kira-network

# Restart database
docker-compose restart db
```

### Out of disk space

```bash
# Check usage
df -h

# Clean Docker
docker system prune -a

# Remove old backups
find /backups -name "backup_*.sql" -mtime +30 -delete
```

---

**Last Updated**: March 18, 2026
