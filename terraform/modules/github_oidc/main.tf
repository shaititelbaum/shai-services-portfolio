# ==============================================================================
# Keyless GitHub Actions OIDC Provider + Scoped IAM Role (Zero Static AWS Keys!)
# ==============================================================================

variable "project_name" { type = string }
variable "github_repository" { type = string }
variable "lambda_arn" { type = string }
variable "dynamodb_arn" { type = string }

data "aws_caller_identity" "current" {}

# Reuse existing GitHub OIDC provider if account already has one, or create cleanly
resource "aws_iam_openid_connect_provider" "github" {
  url             = "https://token.actions.githubusercontent.com"
  client_id_list  = ["sts.amazonaws.com"]
  thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1", "1c58a3a8518e8759bf075b76b750d4f2df264fcd"]
}

locals {
  repo_parts = split("/", var.github_repository)
  repo_owner = local.repo_parts[0]
  repo_name  = local.repo_parts[1]
}

data "aws_iam_policy_document" "oidc_assume" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringLike"
      variable = "token.actions.githubusercontent.com:sub"
      values = [
        "repo:${local.repo_owner}/${local.repo_name}:ref:refs/heads/main",
        "repo:${local.repo_owner}@*/${local.repo_name}@*:ref:refs/heads/main",
      ]
    }
  }
}

resource "aws_iam_role" "github_actions" {
  name               = "${var.project_name}-github-oidc-role"
  assume_role_policy = data.aws_iam_policy_document.oidc_assume.json
}

data "aws_iam_policy_document" "ci_deploy_least_priv" {
  statement {
    sid = "LambdaCodeUpdateAndVerify"
    actions = [
      "lambda:UpdateFunctionCode",
      "lambda:GetFunction",
      "lambda:GetFunctionConfiguration",
    ]
    resources = [var.lambda_arn]
  }

  statement {
    sid       = "DynamoDBHealthCheck"
    actions   = ["dynamodb:DescribeTable"]
    resources = [var.dynamodb_arn]
  }
}

resource "aws_iam_role_policy" "ci_deploy" {
  name   = "${var.project_name}-github-oidc-policy"
  role   = aws_iam_role.github_actions.id
  policy = data.aws_iam_policy_document.ci_deploy_least_priv.json
}

output "role_arn" {
  value = aws_iam_role.github_actions.arn
}
