resource "random_id" "suffix" {
  byte_length = 3
}

locals {
  photos_bucket_name   = "${var.project}-${var.environment}-photos-${random_id.suffix.hex}"
  invoices_bucket_name = "${var.project}-${var.environment}-invoices-${random_id.suffix.hex}"
  iam_user_name        = "${var.project}-${var.environment}-s3-uploader"
}

# ==========================================================
# 1. Public Gadget Photos Bucket (read-only on /listings/*)
# ==========================================================
resource "aws_s3_bucket" "photos" {
  bucket = local.photos_bucket_name
}

resource "aws_s3_bucket_public_access_block" "photos" {
  bucket                  = aws_s3_bucket.photos.id
  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_server_side_encryption_configuration" "photos" {
  bucket = aws_s3_bucket.photos.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_cors_configuration" "photos" {
  bucket = aws_s3_bucket.photos.id
  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "HEAD"]
    allowed_origins = var.allowed_origins
    expose_headers  = ["ETag"]
    max_age_seconds = 3000
  }
}

resource "aws_s3_bucket_policy" "photos_public_read" {
  bucket     = aws_s3_bucket.photos.id
  depends_on = [aws_s3_bucket_public_access_block.photos]

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "PublicReadListingPhotos"
        Effect    = "Allow"
        Principal = "*"
        Action    = "s3:GetObject"
        Resource  = "${aws_s3_bucket.photos.arn}/listings/*"
      }
    ]
  })
}

# ==========================================================
# 2. Private GST Invoices Bucket (strictly locked down)
# ==========================================================
resource "aws_s3_bucket" "invoices" {
  bucket = local.invoices_bucket_name
}

resource "aws_s3_bucket_public_access_block" "invoices" {
  bucket                  = aws_s3_bucket.invoices.id
  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "invoices" {
  bucket = aws_s3_bucket.invoices.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "invoices" {
  bucket = aws_s3_bucket.invoices.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_cors_configuration" "invoices" {
  bucket = aws_s3_bucket.invoices.id
  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "HEAD"]
    allowed_origins = var.allowed_origins
    expose_headers  = ["ETag"]
    max_age_seconds = 3000
  }
}

# ==========================================================
# 3. Least-Privilege IAM Uploader User for Next.js / Vercel
# ==========================================================
resource "aws_iam_user" "uploader" {
  name = local.iam_user_name
}

resource "aws_iam_user_policy" "uploader_s3" {
  name = "${var.project}-${var.environment}-s3-policy"
  user = aws_iam_user.uploader.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:PutObject",
          "s3:GetObject",
          "s3:DeleteObject"
        ]
        Resource = [
          "${aws_s3_bucket.photos.arn}/*",
          "${aws_s3_bucket.invoices.arn}/*"
        ]
      }
    ]
  })
}

resource "aws_iam_access_key" "uploader" {
  user = aws_iam_user.uploader.name
}
