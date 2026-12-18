output "api_base_url" {
  description = "Base URL of the deployed Serverless API (LocalStack or real AWS)"
  value       = module.serverless_api.api_base_url
}

output "dynamodb_table_name" {
  description = "DynamoDB table storing atomic visits and contact inquiries"
  value       = module.serverless_api.dynamodb_table_name
}

output "lambda_function_name" {
  description = "Lambda function name"
  value       = module.serverless_api.lambda_function_name
}

output "github_oidc_role_arn" {
  description = "IAM Role ARN for keyless GitHub Actions OIDC (real AWS only)"
  value       = length(module.github_oidc) > 0 ? module.github_oidc[0].role_arn : "localstack-mode"
}

output "cloudflare_zone_id" {
  description = "Cloudflare Zone ID when enable_cloudflare = true"
  value       = length(module.cloudflare_edge) > 0 ? module.cloudflare_edge[0].zone_id : "disabled"
}
