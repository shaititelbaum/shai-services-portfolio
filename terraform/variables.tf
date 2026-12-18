variable "use_localstack" {
  description = "true = $0 local LocalStack emulator; false = real live AWS account"
  type        = bool
  default     = true
}

variable "localstack_endpoint" {
  description = "LocalStack gateway URL when use_localstack = true"
  type        = string
  default     = "http://localhost:4566"
}

variable "aws_region" {
  description = "Target AWS region (il-central-1 for low-latency Israel traffic)"
  type        = string
  default     = "il-central-1"
}

variable "project_name" {
  description = "Resource naming prefix"
  type        = string
  default     = "shai-services"
}

variable "domain_name" {
  description = "Custom portfolio domain"
  type        = string
  default     = "shai.services"
}

variable "github_repository" {
  description = "GitHub repo allowed to assume the OIDC deploy role (owner/repo)"
  type        = string
  default     = "shaititelbaum/shai-services-portfolio"
}

variable "github_pages_target" {
  description = "GitHub Pages CNAME target for www subdomain"
  type        = string
  default     = "shaititelbaum.github.io"
}

variable "enable_cloudflare" {
  description = "Set true to manage shai.services DNS, SSL & WAF rules via Terraform Cloudflare provider"
  type        = bool
  default     = false
}

variable "cloudflare_proxied" {
  description = "Enable Cloudflare proxy/WAF (keep false briefly while GitHub Pages issues initial TLS cert, then flip true)"
  type        = bool
  default     = false
}

variable "budget_alert_email" {
  description = "Email for AWS Budgets $1 FinOps billing guard"
  type        = string
  default     = "shaittitelbaum@gmail.com"
}

variable "monthly_budget_usd" {
  description = "Monthly AWS FinOps budget threshold in USD"
  type        = string
  default     = "1.0"
}

variable "slack_webhook_url" {
  description = "Optional Slack Incoming Webhook for real-time contact form notifications (#alerts)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "slack_traffic_webhook_url" {
  description = "Optional dedicated Slack Incoming Webhook for real-time visitor traffic notifications (#traffic)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "telemetry_api_key" {
  description = "Shared secret header (X-Telemetry-Key) for authenticated Pi-Edge live uptime heartbeats"
  type        = string
  default     = ""
  sensitive   = true
}
