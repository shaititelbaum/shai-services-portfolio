variable "project_name" { type = string }
variable "aws_region" { type = string }
variable "use_localstack" { type = bool }
variable "localstack_endpoint" { type = string }
variable "allowed_origin" { type = string }
variable "lambda_source_file" { type = string }
variable "slack_webhook_url" {
  type      = string
  sensitive = true
}
variable "slack_traffic_webhook_url" {
  type      = string
  sensitive = true
}
variable "telemetry_api_key" {
  type      = string
  sensitive = true
}

# 1. Single-Table DynamoDB (Always Free Tier — PAY_PER_REQUEST)
resource "aws_dynamodb_table" "telemetry" {
  name         = "${var.project_name}-telemetry"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"
  range_key    = "sk"

  attribute {
    name = "pk"
    type = "S"
  }

  attribute {
    name = "sk"
    type = "S"
  }

  tags = {
    Project   = var.project_name
    ManagedBy = "Terraform"
  }
}

# 2. Least-Privilege IAM Role for Lambda (Strictly scoped to this table + logs)
data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda_exec" {
  name               = "${var.project_name}-api-role"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

data "aws_iam_policy_document" "lambda_policy" {
  statement {
    sid = "DynamoDBTelemetryAccess"
    actions = [
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:UpdateItem",
    ]
    resources = [aws_dynamodb_table.telemetry.arn]
  }

  statement {
    sid = "CloudWatchLogWrite"
    actions = [
      "logs:CreateLogStream",
      "logs:PutLogEvents",
    ]
    resources = ["${aws_cloudwatch_log_group.api_logs.arn}:*"]
  }
}

resource "aws_iam_role_policy" "lambda_inline" {
  name   = "${var.project_name}-api-least-privilege"
  role   = aws_iam_role.lambda_exec.id
  policy = data.aws_iam_policy_document.lambda_policy.json
}

# 3. CloudWatch Log Group (7-day retention for $0 FinOps)
resource "aws_cloudwatch_log_group" "api_logs" {
  name              = "/aws/lambda/${var.project_name}-api"
  retention_in_days = 7
}

# 4. Package Python Lambda Handler via archive_file
data "archive_file" "lambda_zip" {
  type        = "zip"
  source_file = var.lambda_source_file
  output_path = "${path.module}/.build/lambda_handler.zip"
}

resource "aws_lambda_function" "api" {
  function_name    = "${var.project_name}-api"
  role             = aws_iam_role.lambda_exec.arn
  handler          = "lambda_handler.lambda_handler"
  runtime          = "python3.12"
  filename         = data.archive_file.lambda_zip.output_path
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
  memory_size      = 128
  timeout          = 10

  environment {
    variables = {
      DYNAMODB_TABLE_NAME       = aws_dynamodb_table.telemetry.name
      ALLOWED_ORIGIN            = var.allowed_origin
      SLACK_WEBHOOK_URL         = var.slack_webhook_url
      SLACK_TRAFFIC_WEBHOOK_URL = var.slack_traffic_webhook_url
      TELEMETRY_API_KEY         = var.telemetry_api_key
    }
  }

  depends_on = [aws_cloudwatch_log_group.api_logs, aws_iam_role_policy.lambda_inline]

  tags = {
    Project   = var.project_name
    ManagedBy = "Terraform"
  }
}

# 5. API Gateway REST API ({proxy+} -> Lambda Proxy Integration + Throttling)
resource "aws_api_gateway_rest_api" "api" {
  name        = "${var.project_name}-api"
  description = "Serverless telemetry & contact API for shai.services"

  endpoint_configuration {
    types = ["REGIONAL"]
  }
}

resource "aws_api_gateway_resource" "proxy" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  parent_id   = aws_api_gateway_rest_api.api.root_resource_id
  path_part   = "{proxy+}"
}

resource "aws_api_gateway_method" "proxy_any" {
  rest_api_id   = aws_api_gateway_rest_api.api.id
  resource_id   = aws_api_gateway_resource.proxy.id
  http_method   = "ANY"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "lambda_proxy" {
  rest_api_id             = aws_api_gateway_rest_api.api.id
  resource_id             = aws_api_gateway_resource.proxy.id
  http_method             = aws_api_gateway_method.proxy_any.http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.api.invoke_arn
}

resource "aws_api_gateway_deployment" "prod" {
  rest_api_id = aws_api_gateway_rest_api.api.id

  triggers = {
    redeployment = sha1(jsonencode([
      aws_api_gateway_resource.proxy.id,
      aws_api_gateway_method.proxy_any.id,
      aws_api_gateway_integration.lambda_proxy.id,
    ]))
  }

  lifecycle {
    create_before_destroy = true
  }

  depends_on = [aws_api_gateway_integration.lambda_proxy]
}

resource "aws_api_gateway_stage" "prod" {
  deployment_id = aws_api_gateway_deployment.prod.id
  rest_api_id   = aws_api_gateway_rest_api.api.id
  stage_name    = "prod"
}

# Hard Denial-of-Wallet Throttling Guard (5 req/s steady, 10 burst)
resource "aws_api_gateway_method_settings" "throttle" {
  rest_api_id = aws_api_gateway_rest_api.api.id
  stage_name  = aws_api_gateway_stage.prod.stage_name
  method_path = "*/*"

  settings {
    throttling_rate_limit  = 5
    throttling_burst_limit = 10
  }
}

resource "aws_lambda_permission" "apigw_invoke" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.api.execution_arn}/*/*"
}

# 6. CloudWatch Lambda Error Alarm ($0 Free Tier — first 10 alarms free)
resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  alarm_name          = "${var.project_name}-lambda-errors"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 1
  metric_name         = "Errors"
  namespace           = "AWS/Lambda"
  period              = 300
  statistic           = "Sum"
  threshold           = 0
  alarm_description   = "Triggers if shai.services Lambda API encounters runtime errors"

  dimensions = {
    FunctionName = aws_lambda_function.api.function_name
  }
}

output "api_base_url" {
  value = var.use_localstack ? "${var.localstack_endpoint}/restapis/${aws_api_gateway_rest_api.api.id}/prod/_user_request_" : aws_api_gateway_stage.prod.invoke_url
}

output "dynamodb_table_name" {
  value = aws_dynamodb_table.telemetry.name
}

output "dynamodb_table_arn" {
  value = aws_dynamodb_table.telemetry.arn
}

output "lambda_function_name" {
  value = aws_lambda_function.api.function_name
}

output "lambda_arn" {
  value = aws_lambda_function.api.arn
}
