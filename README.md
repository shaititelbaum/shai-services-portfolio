# 🚀 shai.services — Serverless AWS, Cloudflare WAF & Keyless OIDC Portfolio

![AWS](https://img.shields.io/badge/AWS-Lambda_%7C_API_Gateway_%7C_DynamoDB-orange)
![Terraform](https://img.shields.io/badge/Terraform-Modular_DRY_IaC-purple)
![Cloudflare](https://img.shields.io/badge/Cloudflare-DNS_%7C_WAF_%7C_TLS_1.3-F38020)
![OIDC](https://img.shields.io/badge/GitHub_Actions-Keyless_AWS_OIDC-brightgreen)
![FinOps](https://img.shields.io/badge/FinOps-$0.00%2Fmo_Always_Free-10b981)
[![CI/CD — Security, Tests, Terraform & Deploy](https://github.com/shaititelbaum/shai-services-portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/shaititelbaum/shai-services-portfolio/actions/workflows/deploy.yml)

<p align="center">
  <img src="assets/images/cover-shai-services.jpg" alt="shai.services Serverless AWS, Cloudflare Edge WAF & Keyless OIDC Cover" width="900" />
</p>

Production **DevOps Mission Control** portfolio live at **[`https://shai.services`](https://shai.services)** (paired with the live interactive DogOps sandbox at **[`https://dogops.co`](https://dogops.co)**) — engineered as a real **`$0.00/month`** serverless cloud + edge security architecture using **4 DRY Terraform modules**, **AWS Lambda + API Gateway + DynamoDB (`il-central-1`)**, **Cloudflare Edge WAF**, **Keyless GitHub Actions OIDC**, **outbound live Pi-Edge Prometheus heartbeats**, **dual-channel Slack alerting (`#alerts` / `#traffic`)**, and **LocalStack 4.0** parity.

---

## 🏗 Serverless Cloud, Edge WAF & Keyless OIDC Architecture

<p align="center">
  <img src="assets/images/p4-architecture.png" alt="shai.services Serverless AWS, Cloudflare Edge WAF & Keyless OIDC Architecture Diagram" width="960" />
</p>

---

## ✅ Verified Live Production Telemetry & Keyless OIDC CI/CD

### 1. Live Cloudflare Edge (`-TLV`), Custom WAF `403` Block & Real AWS `il-central-1` Proof
<p align="center">
  <img src="assets/images/p4-waf-aws-proof.png" alt="Live Cloudflare WAF 403 Block and AWS Lambda/DynamoDB/Budgets Verification" width="920" />
</p>

### 2. 3/3 Green Keyless AWS OIDC CI/CD Pipeline (Zero Static AWS Keys in GitHub)
<p align="center">
  <img src="assets/images/p4-oidc-cicd-proof.png" alt="3/3 Green Keyless AWS OIDC GitHub Actions CI/CD Run" width="920" />
</p>

### 3. Real-Time Dual-Channel Slack Alerting (`#alerts` Inquiries & `#traffic` Multi-Site Visitors)
<p align="center">
  <img src="assets/images/p4-slack-alerts.png" alt="Real-Time Slack #alerts and #traffic Webhooks via AWS Lambda" width="920" />
</p>

---

## 🔧 Engineering & FinOps Highlights

1. **4 Modular DRY Terraform Modules (`terraform/modules/` — 25 live resources):**
   * `serverless_api/` — Python 3.12 AWS Lambda (128 MB, packaged via `archive_file`), API Gateway REST API with hard `5 req/s` throttling (`10` burst), single-table DynamoDB (`PAY_PER_REQUEST`), least-privilege IAM, and CloudWatch 7-day log retention + Lambda error alarm. Powers atomic `/visits`, honeypot-filtered `/contact`, `/health`, and constant-time `X-Telemetry-Key` authenticated `/telemetry` heartbeats.
   * `cloudflare_edge/` — Declarative Cloudflare DNS (4× GitHub Pages `A` + `www` CNAME), Always HTTPS / TLS 1.3 hardening, and a Free-tier Custom WAF rule blocking `/.env`, `/.git`, `/wp-admin`, `/wp-login`, `/xmlrpc.php`, and `/phpmyadmin` scanners at the edge with `HTTP/2 403`.
   * `github_oidc/` — Keyless GitHub Actions OIDC Identity Provider + IAM Role strictly scoped via `StringLike` to `shaititelbaum/shai-services-portfolio` on `refs/heads/main` (supporting both classic and GitHub's immutable `@<owner_id>/@<repo_id>` OIDC `sub` claims).
   * `finops_guard/` — AWS Budgets `$1.00/mo` forecasted (80%) + actual (100%) billing guard for denial-of-wallet protection.
2. **Live Outbound Pi-Edge Telemetry & Dual-Channel Slack Alerting:**
   * A 15-minute outbound-only cron on Raspberry Pi 5 (`smpi`, **0 open router ports**) queries local Prometheus (`nas_node_exporter`) and pushes live Pi/NAS uptime + container counts to `POST /telemetry` (`hmac.compare_digest` auth), rendering live on `https://shai.services` and in the browser SRE CLI `uptime` command.
   * Dedicated Slack webhooks separate high-signal contact form inquiries (`#alerts`) from real-browser multi-site visitor telemetry (`#traffic` — covering both `shai.services` and `dogops.co` with referrer & device metadata).
3. **1-Variable LocalStack Parity (`use_localstack = true` ↔ `false`):**
   * Validate the full API Gateway → Lambda → DynamoDB stack locally at `$0.00` via `docker-compose.localstack.yml`, then flip `use_localstack = false` to deploy identically to real AWS (`il-central-1`).
4. **DevSecOps CI/CD (`.github/workflows/deploy.yml`):**
   * Every PR & push runs **Gitleaks** full-history secret scanning, **9 Python `unittest`** cases, **`terraform fmt`/`validate`**, **Checkov** IaC security scan, and local asset + CNAME verification.
   * Pushes to `main` automatically deploy static assets to **GitHub Pages** and authenticate to AWS via **short-lived OIDC JWT** (0 static keys) to sync Lambda code and verify DynamoDB health.

---

## 🚀 Quick Start

### Option 1: `$0.00` LocalStack 4.0 Parity Test
```bash
# 1. Start LocalStack 4.0 (Lambda, API Gateway, DynamoDB, IAM, CloudWatch)
docker compose -f docker-compose.localstack.yml up -d

# 2. Provision the serverless stack locally
cd terraform
terraform init
terraform apply -auto-approve

# 3. Smoke-test live local endpoints
API=$(terraform output -raw api_base_url)
curl "$API/health"
curl -X POST "$API/visits"
```

### Option 2: Real AWS (`il-central-1`) + Cloudflare Edge (`$0.00/mo`)
```bash
export CLOUDFLARE_API_TOKEN="<your-scoped-cloudflare-token>"
export TF_VAR_slack_webhook_url="<optional-alerts-slack-webhook-url>"
export TF_VAR_slack_traffic_webhook_url="<optional-traffic-slack-webhook-url>"
export TF_VAR_telemetry_api_key="<random-hex-secret-for-pi-heartbeat>"

cd terraform
# Stage 1: Provision AWS + DNS (proxied=false briefly while GitHub Pages issues TLS cert)
terraform apply -var="use_localstack=false" -var="enable_cloudflare=true" -var="cloudflare_proxied=false"

# Stage 2: Flip Cloudflare proxy + Custom Edge WAF ON
terraform apply -var="use_localstack=false" -var="enable_cloudflare=true" -var="cloudflare_proxied=true"
```
