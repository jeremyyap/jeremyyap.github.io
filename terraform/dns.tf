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
