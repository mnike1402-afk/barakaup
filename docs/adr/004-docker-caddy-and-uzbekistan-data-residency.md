# ADR 004: Production Deployment Architecture (Single-VPS Docker Compose, Caddy, and Uzbekistan Data Residency)

## Status
Accepted

## Context
Deploying the BarakaUP / FoodGO MVP requires a production-ready, highly observable, low-overhead hosting topology that complies with regulatory requirements while providing automatic SSL certificates, zero-downtime rolling updates, and container isolation.

### Legal Mandate: Uzbekistan Data Residency [ПРОВЕРИТЬ ЮРИСТОМ]
Legislation regarding personal data protection [ПРОВЕРИТЬ ЮРИСТОМ: Закон РУз «О персональных данных», требование о локализации баз данных] requires that owners and operators processing personal data of citizens of the Republic of Uzbekistan ensure its collection, systematization, and storage in databases located within the physical territory of the Republic of Uzbekistan.

Foreign cloud services (e.g., AWS us-east-1, DigitalOcean Frankfurt, Vercel multi-region serverless) risk non-compliance with local data sovereignty enforcement. Commercial launch requires formal legal review.

## Decisions

### 1. Single-VPS Topology with Docker Compose
- **Decision:** Deploy the full production stack on a dedicated Virtual Private Server (VPS) located within an accredited data center in Uzbekistan (e.g. Cloud.uz, TPS, Uztelecom Cloud, Server.uz).
- **Stack:**
  - `web`: Next.js 16 running in multi-stage Docker container with non-root user `nextjs` and standalone output.
  - `db`: PostgreSQL 16 + PostGIS 3.4 (`postgis/postgis:16-3.4`).
  - `caddy`: Reverse proxy with automatic Let's Encrypt / ZeroSSL HTTPS certificate provisioning, zstd/gzip compression, and static asset caching.
- **Data Persistence:** Dedicated named Docker volumes for database (`pgdata_prod`), uploaded images (`uploads_prod`), and backups (`backups_prod`).

### 2. Caddy over Nginx
- **Rationale:** Caddy provides fully automatic TLS certificate issuance and renewal via ACME protocol out of the box without requiring manual `certbot` crons. It natively supports HTTP/2 and HTTP/3, gzip and zstd compression, and human-readable configuration files.

### 3. Automated Backup & Recovery Strategy
- Automated scheduled backups using PostgreSQL custom format (`pg_dump -F c`) with gzip compression and retention policies (`scripts/backup-db.cjs`), combined with tested practice restoration scripts (`scripts/restore-db.cjs`).

## Consequences

### Positive:
- Strict compliance with Uzbekistan data residency regulations [ПРОВЕРИТЬ ЮРИСТОМ].
- Extremely low operational cost ($15–$30/month for a 4 vCPU / 8 GB RAM VPS).
- Zero external vendor lock-in; the entire system can be spun up on any Linux machine with `docker compose up`.
- Automated HTTPS without manual certificate renewals.

### Trade-offs:
- Single point of failure: Vertical scaling on a single VPS is sufficient for the Andijan pilot (up to 5,000 DAU). Future horizontal scaling across multiple nodes will require a managed PostgreSQL cluster and S3-compatible object storage (already abstracted in `src/lib/storage.ts`).
- Legal sign-off required: Legal counsel must formally review hosting contracts and registration with the State Personal Data Inspectorate (*«Уточнить у юриста»*).
