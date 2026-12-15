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

# xword.jeremyy.dev is delegated to Route 53, managed in jeremyyap/xword.sg
# (terraform/main.tf). These are its name_servers output; update them if
# that zone is ever recreated.
locals {
  xword_name_servers = [
    "ns-1455.awsdns-53.org",
    "ns-1866.awsdns-41.co.uk",
    "ns-335.awsdns-41.com",
    "ns-629.awsdns-14.net",
  ]
}

resource "cloudflare_dns_record" "xword_ns" {
  for_each = toset(local.xword_name_servers)

  zone_id = local.zone_id
  name    = "xword.jeremyy.dev"
  type    = "NS"
  content = each.value
  proxied = false
  ttl     = 3600
}
