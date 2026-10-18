# BarakaUP / FoodGO — Production Deployment Guide (DEPLOY.md)

This document provides a complete, step-by-step operational manual for provisioning, deploying, maintaining, and recovering the BarakaUP / FoodGO production stack on a single Virtual Private Server (VPS) using Docker Compose and Caddy.

---

## 1. Legal & Regulatory Compliance (Data Residency in Uzbekistan)

> [!IMPORTANT]
> **Uzbekistan Personal Data Residency Mandate:**
> According to **Uzbekistan Personal Data Protection Regulations [ПРОВЕРИТЬ ЮРИСТОМ: Закон РУз «О персональных данных», требование о локализации баз данных]**, the collection, systematization, storage, and processing of personal data belonging to citizens of the Republic of Uzbekistan must be conducted on **physical database servers located within the territory of Uzbekistan**, registered in the State Register of Personal Data Databases.
>
> **Recommended Actions for Production Launch:**
> 1. Provision production infrastructure from accredited local cloud/data center providers operating inside Uzbekistan:
>    - **Cloud.uz** (Datacenter in Tashkent)
>    - **TPS Data Center**
>    - **Uztelecom Cloud**
>    - **Server.uz**
> 2. **Item marked for legal review:** *«Уточнить у юриста»* — Prior to opening public customer registration and taking commercial payments, have legal counsel audit the server hosting contract, the personal data storage declaration, and public offer terms.

---

## 2. Server Sizing & Specifications

### Recommended Minimum VPS Configuration (Andijan Pilot — up to 5,000 DAU):
- **CPU:** 4 vCPU (x86_64 or ARM64)
- **RAM:** 8 GB RAM (Minimum 4 GB with 4 GB Swap enabled)
- **Disk:** 80 GB NVMe SSD (PostgreSQL database, PostGIS vector spatial indexes, WebP image storage)
- **Operating System:** Ubuntu 24.04 LTS (x86_64) or Debian 12
- **Network:** 100 Mbps or 1 Gbps unmetered public IP address (IPv4 + optional IPv6)
- **Firewall Ports:**
  - `22/tcp` (SSH — recommend key-only authentication)
  - `80/tcp` (HTTP — required for Let's Encrypt domain validation and redirect)
  - `443/tcp` (HTTPS — TLS encrypted customer and webhook traffic)

---

## 3. Domain & DNS Configuration

1. Purchase and register your production domain (e.g. `foodgo.uz` or `barakaup.uz`).
2. Add DNS A and AAAA records at your DNS registrar:
   ```
   Type: A     Host: @       Value: <YOUR_SERVER_PUBLIC_IPV4>      TTL: 300
   Type: A     Host: www     Value: <YOUR_SERVER_PUBLIC_IPV4>      TTL: 300
   Type: AAAA  Host: @       Value: <YOUR_SERVER_PUBLIC_IPV6>      TTL: 300 (Optional)
   ```
3. Allow DNS changes to propagate (test via `dig +short foodgo.uz` or `nslookup foodgo.uz`).

---

## 4. Initial Server Setup (One-Time Preparation)

SSH into your freshly provisioned Ubuntu 24.04 server as `root`:

```bash
# 1. Update OS packages
apt update && apt upgrade -y

# 2. Install essential utilities
apt install -y curl wget git ufw htop jq

# 3. Configure Firewall (UFW)
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# 4. Install Docker Engine and Docker Compose Plugin
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
rm get-docker.sh

# 5. Create non-root deploy user
adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

# 6. Prepare deployment directory
mkdir -p /opt/barakaup
chown -R deploy:deploy /opt/barakaup
```

---

## 5. GitHub Repository Secrets & Environment Setup

In your GitHub repository, navigate to **Settings -> Secrets and variables -> Actions** and create the following secrets:

| Secret Name | Description | Example / Instructions |
| :--- | :--- | :--- |
| `SSH_HOST` | Public IP or hostname of your VPS | `194.58.120.45` or `vps.foodgo.uz` |
| `SSH_USER` | Deploy user created in step 4 | `deploy` |
| `SSH_PORT` | SSH port (default: 22) | `22` |
| `SSH_PRIVATE_KEY` | Private SSH key matching the public key in `/home/deploy/.ssh/authorized_keys` | `-----BEGIN OPENSSH PRIVATE KEY-----...` |

### GitHub Environment Protection:
1. Navigate to **Settings -> Environments** and click **New environment**.
2. Name it `production`.
3. Check **Required reviewers** and assign yourself or the tech lead.
4. Add environment variable `DOMAIN_NAME` = `foodgo.uz`.

Now, any deployment to production will require manual click-to-approve confirmation in the GitHub Actions UI before SSH commands execute.

---

## 6. First Manual Deployment (Bootstrap)

Log in to the server as user `deploy`:

```bash
ssh deploy@<YOUR_SERVER_IP>

# 1. Clone repository into deployment directory
cd /opt/barakaup
git clone https://github.com/mnike1402-afk/barakaup.git .

# 2. Create production environment file
cp .env.production.example .env.production

# 3. Generate strong cryptographic keys and configure credentials
# Generate 64-character hex secrets:
openssl rand -hex 32 # Use for JWT_SECRET
openssl rand -hex 32 # Use for QR_HMAC_SECRET
openssl rand -hex 32 # Use for CRON_SECRET
openssl rand -hex 24 # Use for POSTGRES_PASSWORD

# Edit .env.production with nano or vim:
nano .env.production
```

Ensure `.env.production` has:
- `DOMAIN_NAME="foodgo.uz"`
- `DATABASE_URL="postgresql://barakaup_admin:<GENERATED_PASSWORD>@db:5432/barakaup?schema=public"`
- `JWT_SECRET="<GENERATED_HEX>"`
- `QR_HMAC_SECRET="<GENERATED_HEX>"`
- `CRON_SECRET="<GENERATED_HEX>"`
- `NODE_ENV="production"`

### 4. Build and Start Docker Containers:

```bash
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

### 5. Load Initial Geographic & Launch Zone Data:

Run the geospatial ingestion pipeline inside the application container:

```bash
docker compose -f docker-compose.prod.yml exec web npm run geo:load
```

### 6. Seed Initial Demo / Production Baseline (Optional):

```bash
docker compose -f docker-compose.prod.yml exec web npm run db:seed
```

---

## 7. Verification & Health Monitoring

### 7.1 Verify Service Health:
Run from the server command line:

```bash
curl -i http://localhost:3000/api/health
```

Expected HTTP response (`200 OK`):
```json
{
  "status": "ok",
  "service": "barakaup-foodgo-api",
  "timestamp": "2026-10-18T22:00:00.000Z",
  "uptimeSeconds": 142,
  "database": {
    "status": "connected",
    "migrations": { "appliedCount": 1 }
  }
}
```

### 7.2 Verify HTTPS and Caddy Certificate:
Visit `https://foodgo.uz` in your browser. Ensure the SSL certificate is valid and issued automatically by Let's Encrypt.

### 7.3 View Container Logs:
```bash
docker compose -f docker-compose.prod.yml logs -f web
docker compose -f docker-compose.prod.yml logs -f caddy
docker compose -f docker-compose.prod.yml logs -f db
```

---

## 8. Automated Deployments via GitHub Actions

When you create and push a git release tag (e.g., `v0.5.0` or `v0.6.0`):

```bash
git tag v0.6.0
git push origin v0.6.0
```

1. The `.github/workflows/deploy.yml` pipeline triggers automatically.
2. A prompt appears in GitHub Actions requesting your approval to deploy to `production`.
3. Once approved, the pipeline connects over SSH, records the previous image ID, builds the new image, starts the container, and verifies `/api/health`.
4. If `/api/health` returns HTTP 200, the deployment succeeds.
5. If `/api/health` fails or times out, the script **automatically rolls back** to the previous working Docker image.

---

## 9. Rollback Procedure (Manual Fallback)

If an issue occurs and you need to manually roll back to a specific previous tag:

```bash
cd /opt/barakaup

# 1. Checkout previous known good tag
git checkout v0.4.0

# 2. Rebuild and restart web container
docker compose -f docker-compose.prod.yml build web
docker compose -f docker-compose.prod.yml up -d web

# 3. Verify health
curl -s http://localhost:3000/api/health
```

---

## 10. Database Backup & Disaster Recovery

### 10.1 Automated Scheduled Backups (Cron):
Set up a daily cron job to run `scripts/backup-db.cjs`:

```bash
crontab -e
```

Add the following line (runs daily at 03:00 AM):
```cron
0 3 * * * cd /opt/barakaup && docker compose -f docker-compose.prod.yml exec -T web node scripts/backup-db.cjs >> /var/log/barakaup_backup.log 2>&1
```

The script automatically:
- Executes `pg_dump` with custom compressed format (`-F c`).
- Saves compressed archives to `/opt/barakaup/backups/barakaup_backup_YYYY-MM-DDTHH-MM-SS.dump`.
- Enforces retention: automatically deletes archives older than the 14 most recent runs.

### 10.2 Restoring from a Backup (Tested & Verified):
To restore a backup into the database:

```bash
cd /opt/barakaup

# Option A: Restore the most recent backup
docker compose -f docker-compose.prod.yml exec -T web node scripts/restore-db.cjs --clean

# Option B: Restore a specific timestamped backup
docker compose -f docker-compose.prod.yml exec -T web node scripts/restore-db.cjs --file=/app/backups/barakaup_backup_2026-10-18T21-45-29.dump --clean
```

---

## 11. Production Operations Checklist for the Human Administrator

Before launching publicly to customers in Andijan, complete this checklist:

1. [ ] **Hosting:** VPS hosted inside Uzbekistan (Cloud.uz / TPS / Uztelecom) with minimum 4 vCPU / 8 GB RAM.
2. [ ] **Legal:** Consult counsel regarding data residency compliance and consumer terms (*«Уточнить у юриста»* [ПРОВЕРИТЬ ЮРИСТОМ]).
3. [ ] **DNS:** A records pointing domain `foodgo.uz` to the VPS IP.
4. [ ] **Payment Contracts:**
   - [ ] Sign merchant agreement with Payme (obtain `PAYME_MERCHANT_ID` and `PAYME_KEY`).
   - [ ] Sign merchant agreement with Click (obtain `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, and `CLICK_SECRET_KEY`).
   - [ ] Sign merchant agreement with Uzum Pay (obtain `UZUM_MERCHANT_ID` and `UZUM_SECRET_KEY`).
5. [ ] **Translations:** Have a native Uzbek speaker review `messages/uz.json` to verify dialect accuracy in Andijan.
6. [ ] **Cron:** Configure cron endpoint secret (`CRON_SECRET`) and cron schedule for `/api/cron/release-holds` and `/api/cron/cleanup`.
