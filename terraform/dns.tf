# The personal site, served by GitHub Pages (jeremyyap/jeremyyap.github.io)
# through Cloudflare's proxy. ttl = 1 means "automatic", required when proxied.

resource "cloudflare_dns_record" "apex" {
  zone_id = local.zone_id
  name    = "jeremyy.dev"
  type    = "CNAME"
  content = "jeremyyap.github.io"
  proxied = true
  ttl     = 1
}

resource "cloudflare_dns_record" "www" {
  zone_id = local.zone_id
  name    = "www.jeremyy.dev"
  type    = "CNAME"
  content = "jeremyyap.github.io"
  proxied = true
  ttl     = 1
}

# xword.jeremyy.dev, served by CloudFront (jeremyyap/xword-sg, terraform/).
# DNS-only: Cloudflare's proxy would put a second CDN in front of CloudFront.

resource "cloudflare_dns_record" "xword" {
  zone_id = local.zone_id
  name    = "xword.jeremyy.dev"
  type    = "CNAME"
  content = "d1o2y20qq35utr.cloudfront.net" # aws_cloudfront_distribution.site
  proxied = false
  ttl     = 300
}

# Proves ownership of xword.jeremyy.dev to ACM. Keep it: the certificate
# renews automatically only while this record resolves.
resource "cloudflare_dns_record" "xword_cert_validation" {
  zone_id = local.zone_id
  name    = "_5e2c5f2ffa83aa41c4b5bade5a424ccc.xword.jeremyy.dev"
  type    = "CNAME"
  content = "_5bd1187400f83ae9bee37e1d929b40fe.wzccmgtwzk.acm-validations.aws"
  proxied = false
  ttl     = 300
}

# cryptic.jeremyy.dev, served by CloudFront (jeremyyap/cryptic-sg,
# terraform/site.tf). DNS-only, like xword.jeremyy.dev.
resource "cloudflare_dns_record" "cryptic" {
  zone_id = local.zone_id
  name    = "cryptic.jeremyy.dev"
  type    = "CNAME"
  content = "d24x5163t34u33.cloudfront.net"
  proxied = false
  ttl     = 300
}

# Proves ownership of cryptic.jeremyy.dev to ACM. Keep it: the certificate
# renews automatically only while this record resolves.
resource "cloudflare_dns_record" "cryptic_cert_validation" {
  zone_id = local.zone_id
  name    = "_33f31a32214cec3d740db0be65298f63.cryptic.jeremyy.dev"
  type    = "CNAME"
  content = "_24af9488d48937a62158adb8e32b5ee5.wzccmgtwzk.acm-validations.aws"
  proxied = false
  ttl     = 300
}

# login.jeremyy.dev, the login page for xword.jeremyy.dev (an Auth0 custom
# domain). DNS-only, or Auth0 can't verify it or renew its certificate.
resource "cloudflare_dns_record" "login" {
  zone_id = local.zone_id
  name    = "login.jeremyy.dev"
  type    = "CNAME"
  content = "dev-wzadxrbi8nvn8iuk-cd-qyusuxunyoxrhuvp.edge.tenants.us.auth0.com"
  proxied = false
  ttl     = 300
}

# spg.jeremyy.dev, Singapore Party Games: a Cloudflare Worker, deployed from
# jeremyyap/spg. The Worker answers every request, so the record only has to
# exist and be proxied: 100:: is a reserved address that goes nowhere.
resource "cloudflare_dns_record" "spg" {
  zone_id = local.zone_id
  name    = "spg.jeremyy.dev"
  type    = "AAAA"
  content = "100::"
  proxied = true
  ttl     = 1
}

# A route rather than a Workers custom domain, because a custom domain needs a
# token that can edit every Worker in the account.
resource "cloudflare_workers_route" "spg" {
  zone_id = local.zone_id
  pattern = "spg.jeremyy.dev/*"
  script  = "spg" # the name in jeremyyap/spg, cloudflare.config.ts
}
