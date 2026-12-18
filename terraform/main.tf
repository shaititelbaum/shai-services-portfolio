# ==============================================================================
# shai.services — Modular Serverless AWS + Cloudflare Edge + Keyless OIDC IaC
# 1-Variable Switch:
#   use_localstack = true   -> $0.00 local parity test against LocalStack 4.0
#   use_localstack = false  -> Real live AWS (Always Free Tier) + OIDC + Budgets
# ==============================================================================

terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.4"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.40"
    }
  }
}

provider "aws" {
  region                      = var.aws_region
  access_key                  = var.use_localstack ? "test" : null
  secret_key                  = var.use_localstack ? "test" : null
  skip_credentials_validation = var.use_localstack
  skip_metadata_api_check     = var.use_localstack
  skip_requesting_account_id  = var.use_localstack

  dynamic "endpoints" {
    for_each = var.use_localstack ? [1] : []
    content {
      apigateway     = var.localstack_endpoint
      cloudwatch     = var.localstack_endpoint
      cloudwatchlogs = var.localstack_endpoint
      dynamodb       = var.localstack_endpoint
      iam            = var.localstack_endpoint
      lambda         = var.localstack_endpoint
      sts            = var.localstack_endpoint
    }
  }
}

# Cloudflare reads CLOUDFLARE_API_TOKEN from environment when enable_cloudflare = true
provider "cloudflare" {
  api_token = var.enable_cloudflare ? null : "0000000000000000000000000000000000000000"
}

module "serverless_api" {
  source                    = "./modules/serverless_api"
  project_name              = var.project_name
  aws_region                = var.aws_region
  use_localstack            = var.use_localstack
  localstack_endpoint       = var.localstack_endpoint
  allowed_origin            = "https://${var.domain_name}"
  lambda_source_file        = "${path.module}/../backend/lambda_handler.py"
  slack_webhook_url         = var.slack_webhook_url
  slack_traffic_webhook_url = var.slack_traffic_webhook_url
  telemetry_api_key         = var.telemetry_api_key
}

module "github_oidc" {
  count             = var.use_localstack ? 0 : 1
  source            = "./modules/github_oidc"
  project_name      = var.project_name
  github_repository = var.github_repository
  lambda_arn        = module.serverless_api.lambda_arn
  dynamodb_arn      = module.serverless_api.dynamodb_table_arn
}

module "finops_guard" {
  count             = var.use_localstack ? 0 : 1
  source            = "./modules/finops_guard"
  project_name      = var.project_name
  alert_email       = var.budget_alert_email
  monthly_limit_usd = var.monthly_budget_usd
}

module "cloudflare_edge" {
  count               = var.enable_cloudflare ? 1 : 0
  source              = "./modules/cloudflare_edge"
  domain_name         = var.domain_name
  github_pages_target = var.github_pages_target
  proxied             = var.cloudflare_proxied
}
