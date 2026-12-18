# ==============================================================================
# Cloudflare Edge IaC — DNS for GitHub Pages + HTTPS Strict + Free-Tier WAF Rule
# ==============================================================================

terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.40"
    }
  }
}

variable "domain_name" { type = string }
variable "github_pages_target" { type = string }
variable "proxied" { type = bool }

locals {
  github_pages_ips = toset([
    "185.199.108.153",
    "185.199.109.153",
    "185.199.110.153",
    "185.199.111.153",
  ])
}

data "cloudflare_zone" "site" {
  name = var.domain_name
}

resource "cloudflare_record" "apex_github_pages" {
  for_each = local.github_pages_ips
  zone_id  = data.cloudflare_zone.site.id
  name     = "@"
  type     = "A"
  content  = each.value
  proxied  = var.proxied
  ttl      = var.proxied ? 1 : 300
  comment  = "Managed by Terraform — GitHub Pages apex for ${var.domain_name}"
}

resource "cloudflare_record" "www_cname" {
  zone_id = data.cloudflare_zone.site.id
  name    = "www"
  type    = "CNAME"
  content = var.github_pages_target
  proxied = var.proxied
  ttl     = var.proxied ? 1 : 300
  comment = "Managed by Terraform — www CNAME to GitHub Pages"
}

resource "cloudflare_zone_settings_override" "security_hardening" {
  zone_id = data.cloudflare_zone.site.id
  settings {
    always_use_https         = "on"
    automatic_https_rewrites = "on"
    min_tls_version          = "1.2"
    tls_1_3                  = "on"
    ssl                      = "full"
  }
}

# Free-Tier Custom WAF Rule: Block common scanner probes (/.env, /.git, /wp-admin, /xmlrpc.php) at Cloudflare Edge
resource "cloudflare_ruleset" "waf_block_scanners" {
  zone_id     = data.cloudflare_zone.site.id
  name        = "shai-services-edge-waf"
  description = "Managed by Terraform — block automated vulnerability scanners at Cloudflare Edge"
  kind        = "zone"
  phase       = "http_request_firewall_custom"

  rules {
    action      = "block"
    description = "Block exploit/secret scanner paths (.env, .git, wp-admin, phpmyadmin)"
    enabled     = true
    expression  = "(http.request.uri.path contains \"/.env\") or (http.request.uri.path contains \"/.git\") or (http.request.uri.path contains \"/wp-admin\") or (http.request.uri.path contains \"/wp-login\") or (http.request.uri.path contains \"/xmlrpc.php\") or (http.request.uri.path contains \"/phpmyadmin\")"
  }
}

output "zone_id" {
  value = data.cloudflare_zone.site.id
}
