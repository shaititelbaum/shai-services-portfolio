# 🚀 shai.services — Serverless AWS, Cloudflare WAF & Keyless OIDC Portfolio

![AWS](https://img.shields.io/badge/AWS-Lambda_%7C_API_Gateway_%7C_DynamoDB-orange)
![Terraform](https://img.shields.io/badge/Terraform-Modular_DRY_IaC-purple)
![Cloudflare](https://img.shields.io/badge/Cloudflare-DNS_%7C_WAF_%7C_TLS_1.3-F38020)
![FinOps](https://img.shields.io/badge/FinOps-$0.00%2Fmo_Always_Free-brightgreen)
[![CI/CD — Security, Tests, Terraform & Deploy](https://github.com/shaititelbaum/shai-services-portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/shaititelbaum/shai-services-portfolio/actions/workflows/deploy.yml)

Production **DevOps Mission Control** portfolio at **[`https://shai.services`](https://shai.services)** — engineered as a real `$0.00/month` serverless cloud architecture using **Modular Terraform**, **AWS Lambda + API Gateway + DynamoDB**, **Cloudflare Edge WAF**, **Keyless GitHub Actions OIDC**, and **LocalStack 4.0** parity.

---

## 🏗 Serverless Cloud & Edge Security Architecture

```mermaid
flowchart LR
    Visitor((Visitor)) -->|HTTPS / TLS 1.3| CF["Cloudflare Edge (Terraform)\nDNS + Custom WAF Scanner Block + DDoS"]
    CF -->|Static Assets| GHP["GitHub Pages Global CDN\n(shai.services · $0/mo)"]
    GHP -->|"GET/POST /visits\nPOST /contact"| APIGW["Amazon API Gateway (REST)\n5 req/s Throttle · 10 Burst"]
    APIGW -->|AWS_PROXY| Lambda["AWS Lambda (Python 3.12)\nLeast-Privilege IAM · 128MB"]
    Lambda -->|Atomic Counter & Inquiries| DDB[("Amazon DynamoDB\nPAY_PER_REQUEST · Always Free")]
    Lambda -->|7d Retention| CW["CloudWatch Logs & Error Alarm"]
    Lambda -.->|Optional Inquiry Alert| Slack["Slack Webhook"]
    Budget["AWS Budgets ($1.00/mo Guard)"] -.->|FinOps Alert| Email["Billing Alert"]

    GHA["GitHub Actions CI/CD"] -->|OIDC Short-Lived Token| IAM["IAM OIDC Role\n(Zero Static Keys)"]
    GHA -->|Gitleaks + PyTest + Checkov + TF| GHP
```

---

## 🔧 DevOps & FinOps Highlights

1. **DRY Modular Terraform (`terraform/modules/`):**
   * `serverless_api/` — Python 3.12 AWS Lambda (zipped via `archive_file`), API Gateway with hard `5 req/s` throttling, single-table DynamoDB (`PAY_PER_REQUEST`), least-privilege IAM, and CloudWatch 7-day logs + error alarm.
   * `cloudflare_edge/` — Declarative Cloudflare DNS (`A` + `www CNAME`), TLS 1.3/HTTPS hardening, and Free-tier Custom WAF rule blocking `/.env`, `/.git`, `/wp-admin`, and `/phpmyadmin` scanners at the edge.
   * `github_oidc/` — Keyless GitHub Actions OIDC Identity Provider + IAM Role strictly scoped to `repo:shaititelbaum/shai-services-portfolio:ref:refs/heads/main`.
   * `finops_guard/` — AWS Budgets `$1.00/mo` forecasted + actual billing alarm for denial-of-wallet protection.
2. **1-Variable LocalStack Parity (`use_localstack = true`):**
   * Test the entire API Gateway → Lambda → DynamoDB stack locally at `$0.00` via `docker-compose.localstack.yml`, then flip `use_localstack = false` to deploy identically to real AWS (`il-central-1`).
3. **DevSecOps CI/CD (`.github/workflows/deploy.yml`):**
   * Runs Gitleaks secret scanning, Python `unittest` suite, `terraform fmt`/`validate`, Checkov IaC security scan, local asset/CNAME verification, and automated GitHub Pages deployment.

---

## 🚀 Quick Start ($0 LocalStack Verification)

```bash
# 1. Start LocalStack 4.0 (Lambda, API Gateway, DynamoDB, IAM, CloudWatch)
docker compose -f docker-compose.localstack.yml up -d

# 2. Provision the serverless stack locally
cd terraform
terraform init
terraform apply -auto-approve

# 3. Smoke-test the live local endpoints
API=$(terraform output -raw api_base_url)
curl "$API/health"
curl -X POST "$API/visits"
```

### Deploy to Real AWS + Cloudflare (`$0.00/mo` Always Free)

```bash
export CLOUDFLARE_API_TOKEN="<your-scoped-cloudflare-token>"
cd terraform
terraform apply \
  -var="use_localstack=false" \
  -var="enable_cloudflare=true" \
  -var="cloudflare_proxied=false"
```
