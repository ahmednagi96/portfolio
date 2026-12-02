#!/usr/bin/env sh
# Build a deployable copy of the site in dist/.
#
# Usage:
#   scripts/build.sh                                  # plain copy, works under any path
#   scripts/build.sh http://203.0.113.10/portfolio    # also adds canonical URL, absolute
#                                                     # Open Graph links, robots.txt and sitemap.xml
#
# The site only uses relative links, so the same files work at /, /portfolio/ or any other sub-path.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
SRC="$ROOT/site"
OUT="${OUT_DIR:-$ROOT/dist}"
SITE_URL="${1:-${SITE_URL:-}}"
SITE_URL="${SITE_URL%/}"

# Start from an empty output folder so files removed from site/ do not linger in a deploy.
case "$OUT" in
  ""|/|"$ROOT"|"$SRC") echo "Refusing to clean OUT_DIR=$OUT" >&2; exit 1 ;;
esac
rm -rf "$OUT"
mkdir -p "$OUT"
cp -R "$SRC/." "$OUT/"

if [ -n "$SITE_URL" ]; then
  case "$SITE_URL" in
    http://*|https://*) ;;
    *) echo "SITE_URL must start with http:// or https://" >&2; exit 1 ;;
  esac

  META="<link rel=\"canonical\" href=\"$SITE_URL/\"> <meta property=\"og:url\" content=\"$SITE_URL/\">"
  sed -i.bak \
    -e "s#<meta property=\"og:image\" content=\"assets/img/og-image.jpg\">#<meta property=\"og:image\" content=\"$SITE_URL/assets/img/og-image.jpg\">#" \
    -e "s#<!-- site-url-meta:.*-->#$META#" \
    "$OUT/index.html"
  rm -f "$OUT/index.html.bak"

  printf 'User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n' "$SITE_URL" > "$OUT/robots.txt"
  cat > "$OUT/sitemap.xml" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>$SITE_URL/</loc><lastmod>$(date -u +%Y-%m-%d)</lastmod></url>
</urlset>
EOF
  echo "Built $OUT for $SITE_URL"
else
  echo "Built $OUT (no SITE_URL given, so no canonical URL, robots.txt or sitemap)"
fi
