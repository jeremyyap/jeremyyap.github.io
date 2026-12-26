terraform {
  # 1.10+ for S3 state locking (use_lockfile).
  required_version = ">= 1.10"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.30"
    }
  }

  backend "s3" {
    bucket       = "terraform.jeremyy.dev"
    key          = "jeremyy-dev-dns/terraform.tfstate"
    region       = "ap-southeast-1"
    use_lockfile = true
  }
}

# Reads CLOUDFLARE_API_TOKEN from the environment (see
# ../.github/workflows/terraform.yml and ../.env.example).
provider "cloudflare" {}

data "cloudflare_zone" "main" {
  filter = {
    name = "jeremyy.dev"
  }
}

locals {
  zone_id = data.cloudflare_zone.main.zone_id
}
