# Deploying CommentBot to a VPS

Target domain: **instagrambot.officialdigitalmarketing.in**

This guide assumes a fresh Ubuntu 22.04/24.04 VPS with root/sudo SSH access.

---

## 1. Connect to your VPS

```bash
ssh root@YOUR_SERVER_IP
```

---

## 2. Install system dependencies

```bash
apt update && apt upgrade -y

# Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Git, build tools
apt install -y git build-essential

# MySQL
apt install -y mysql-server

# Redis
apt install -y redis-server
systemctl enable redis-server --now

# Nginx
apt install -y nginx

# PM2 (process manager)
npm install -g pm2
```

---

## 3. Configure MySQL

```bash
mysql_secure_installation
```

Then create the database and a dedicated user:

```bash
mysql -u root -p
```

```sql
CREATE DATABASE commentbot_db;
CREATE USER 'commentbot'@'localhost' IDENTIFIED BY 'CHOOSE_A_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON commentbot_db.* TO 'commentbot'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

---

## 4. Clone the project

```bash
cd /var/www
git clone https://github.com/deepmoga/Instagram-auto-bot-like-share-comment.git commentbot
cd commentbot
npm install --production
```

---

## 5. Configure environment variables

```bash
cp .env.example .env
nano .env
```

Set production values:

```ini
PORT=3000
NODE_ENV=production

DB_HOST=localhost
DB_PORT=3306
DB_NAME=commentbot_db
DB_USER=commentbot
DB_PASS=CHOOSE_A_STRONG_PASSWORD

REDIS_HOST=localhost
REDIS_PORT=6379

JWT_SECRET=<generate with: openssl rand -hex 32>
ANTHROPIC_API_KEY=<your real Anthropic key>

WEBHOOK_VERIFY_TOKEN=<generate with: openssl rand -hex 16>
META_APP_SECRET=<your Meta app secret>

ENCRYPTION_KEY=<exactly 32 random characters - openssl rand -hex 16>

FRONTEND_URL=https://instagrambot.officialdigitalmarketing.in
```

> Generate secrets quickly:
> ```bash
> openssl rand -hex 32   # for JWT_SECRET
> openssl rand -hex 16   # for ENCRYPTION_KEY (32 hex chars) and WEBHOOK_VERIFY_TOKEN
> ```

---

## 6. Seed the superadmin

```bash
npm run seed:admin
```

This creates `admin@commentbot.com` / `Admin@123`. **Change this password after first login** (or update the seeder before running).

---

## 7. Start the app with PM2

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup   # follow the printed command to enable PM2 on boot
```

Check logs:

```bash
pm2 logs commentbot-api
```

---

## 8. Configure Nginx reverse proxy

```bash
cp deploy/nginx.conf /etc/nginx/sites-available/instagrambot.officialdigitalmarketing.in
ln -s /etc/nginx/sites-available/instagrambot.officialdigitalmarketing.in /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

Make sure your domain's DNS **A record** points to your VPS's IP address before continuing.

---

## 9. Enable HTTPS (SSL)

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d instagrambot.officialdigitalmarketing.in
```

Certbot will edit the Nginx config to add a 443 server block and auto-renew the cert.

---

## 10. Configure firewall (if using ufw)

```bash
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
```

---

## 11. Verify

```bash
curl https://instagrambot.officialdigitalmarketing.in/health
```

Should return:
```json
{ "success": true, "message": "CommentBot API is running" }
```

---

## 12. Set up the Meta Webhook

In your Meta App dashboard, set the webhook callback URL to:

```
https://instagrambot.officialdigitalmarketing.in/api/webhook/<social_account_id>
```

Verify token = the `WEBHOOK_VERIFY_TOKEN` value from your `.env`.

---

## 13. Future deployments (updates)

```bash
cd /var/www/commentbot
git pull origin main
npm install --production
pm2 restart commentbot-api
```
