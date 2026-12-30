# Nivaar NCR — AWS Terraform Stack

Provisions the **Mumbai (`ap-south-1`)** S3 storage & IAM setup in one command:
- Public-read (scoped to `/listings/*`) encrypted photos bucket with CORS
- Strictly private encrypted + versioned GST invoices bucket
- Least-privilege IAM user (`nivaar-ncr-<env>-s3-uploader`) + access key

## Usage
```bash
# 1. Authenticate AWS CLI (use an IAM admin profile, not root long-lived keys if possible)
aws configure

# 2. Initialize & review plan
cd infra/terraform
terraform init
terraform plan

# 3. Apply
terraform apply

# 4. Print values for .env (keep secret private!)
terraform output env_snippet
terraform output -raw s3_secret_access_key
```

> **Security:** Never commit `terraform.tfstate`, `.terraform/`, or `*.tfvars` containing secrets (already keep them in `.gitignore`).
