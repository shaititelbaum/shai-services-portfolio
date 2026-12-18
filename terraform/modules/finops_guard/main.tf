# ==============================================================================
# FinOps Cost Guard — AWS Budgets $1.00/mo Alert (Denial-of-Wallet Protection)
# ==============================================================================

variable "project_name" { type = string }
variable "alert_email" { type = string }
variable "monthly_limit_usd" { type = string }

resource "aws_budgets_budget" "monthly_guard" {
  name         = "${var.project_name}-monthly-finops-guard"
  budget_type  = "COST"
  limit_amount = var.monthly_limit_usd
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = [var.alert_email]
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = [var.alert_email]
  }
}
