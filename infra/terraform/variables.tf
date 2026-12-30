variable "aws_region" {
  description = "AWS region (ap-south-1 Mumbai recommended for Delhi NCR)"
  type        = string
  default     = "ap-south-1"
}

variable "project" {
  description = "Project slug prefix for AWS resources"
  type        = string
  default     = "nivaar-ncr"
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
}

variable "allowed_origins" {
  description = "CORS origins allowed to PUT/GET listing photos via presigned URLs"
  type        = list(string)
  default = [
    "http://localhost:3000",
    "https://*.vercel.app"
  ]
}
