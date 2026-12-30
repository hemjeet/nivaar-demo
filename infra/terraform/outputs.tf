output "s3_region" {
  value = var.aws_region
}

output "s3_photos_bucket" {
  value = aws_s3_bucket.photos.bucket
}

output "s3_invoices_bucket" {
  value = aws_s3_bucket.invoices.bucket
}

output "s3_access_key_id" {
  value = aws_iam_access_key.uploader.id
}

output "s3_secret_access_key" {
  value     = aws_iam_access_key.uploader.secret
  sensitive = true
}

output "env_snippet" {
  description = "Copy these keys into .env (run terraform output -raw s3_secret_access_key for the secret)"
  value       = <<-EOT
    S3_REGION="${var.aws_region}"
    S3_BUCKET="${aws_s3_bucket.photos.bucket}"
    S3_PRIVATE_BUCKET="${aws_s3_bucket.invoices.bucket}"
    S3_ACCESS_KEY_ID="${aws_iam_access_key.uploader.id}"
    S3_SECRET_ACCESS_KEY="<run: terraform output -raw s3_secret_access_key>"
  EOT
}
