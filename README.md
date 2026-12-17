# 🚀 shai.services — DevOps & Cloud Infrastructure Mission Control Portfolio

[![CI/CD — Security Scan & Deploy](https://github.com/shaititelbaum/shai-services-portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/shaititelbaum/shai-services-portfolio/actions/workflows/deploy.yml)

Personal DevOps & Cloud Infrastructure portfolio live at **[`https://shai.services`](https://shai.services)**, showcasing three end-to-end systems spanning physical hardware, bare-metal Linux/Ansible, and cloud-native AWS EKS & GitOps.

## 🏗 Architecture & `$0.00/month` DevOps Deployment
* **Zero-Build Static Performance:** Hand-crafted semantic HTML5, modern CSS Grid/Glassmorphism, and vanilla ES6 JavaScript (interactive project tabs, keyboard-navigable Lightbox gallery, interactive `shai@smpi:~$` SRE CLI, and live GitHub API telemetry).
* **Automated CI/CD Pipeline (`.github/workflows/deploy.yml`):** Every commit runs **Gitleaks** secret scanning + local asset/CNAME integrity verification before deploying atomically to **GitHub Pages** via `actions/deploy-pages@v4` with enforced HTTPS on `shai.services`.

## 🔗 Featured Production Systems
1. **[`smarthome-iot-aws-pipeline`](https://github.com/shaititelbaum/smarthome-iot-aws-pipeline)** — 4x ESP32-S3 dual-mmWave radar nodes, DRY ESPHome, MQTT → Python `boto3` → Modular Terraform AWS (`Kinesis`, `DynamoDB`, `SSM`, `S3 Glacier DR`, `CloudWatch`, Slack) validated at `$0` via LocalStack.
2. **[`pi-edge-homelab-iac`](https://github.com/shaititelbaum/pi-edge-homelab-iac)** — 24/7 Raspberry Pi 5 + 3.7TB NFSv4 NAS (`891 µs` local IOPS), Ansible, self-healing Linux networking, Tailscale/WireGuard zero-trust, and Prometheus/Grafana observability.
3. **[`dogops-infra`](https://github.com/shaititelbaum/dogops-infra) / [`dogops-gitops`](https://github.com/shaititelbaum/dogops-gitops) / [`devops-dogops-app`](https://github.com/shaititelbaum/devops-dogops-app)** — Grade-96 AWS EKS + Terragrunt + ArgoCD Umbrella Chart + Karpenter Spot + KEDA + External Secrets Operator (IRSA) + Tailscale + Grafana Tempo.
