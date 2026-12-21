# Ahmed Nagi, Backend Developer

Personal portfolio of Ahmed Nagi Khafagi, backend developer in Dubai (ASP.NET Core and Laravel).

The site is hand-written HTML, CSS and JavaScript: no framework, no build step and no trackers. Motion uses GSAP (ScrollTrigger and SplitText), vendored into the repo so it works under a strict `script-src 'self'` Content Security Policy, and every animation is turned off for visitors who ask for reduced motion. The first load is about 170 KB with gzip, and the site uses only relative links, so it works at the root of a domain or under any sub-path such as `http://<server-ip>/portfolio/`.

## What is on the page

- **Hero**: name, pitch, CV download, WhatsApp, and a title block with role, stack, location and availability.
- **Running in production**: Al-Badr Pro ERP (25,000+ users) and the Rmoz client apps (100+ users each).
- **E-Commerce Microservices**: the flagship .NET project, with an interactive model of the checkout saga. Visitors can take RabbitMQ down, deliver a message twice or time out an order, and watch the outbox, inbox and compensation keep the data correct.
- **Problems solved**: concurrency and consistency problems from real projects, and where the code lives.
- **More projects**, **Experience and education** (on one time scale), **Stack**, **Hire me** (for freelance clients) and **Contact**.

## Structure

```
site/                    the website (deploy only this folder)
  index.html
  assets/css/site.css
  assets/js/boot.js      runs before first paint; shows everything if the motion script fails
  assets/js/site.js      menu, scroll progress, hero intro, data-flow canvas, reveals, counters, career bars, checkout saga demo
  assets/vendor/         GSAP 3.13.0 core, ScrollTrigger and SplitText (free GSAP standard license)
  assets/fonts/          Geist and Geist Mono variable fonts (self-hosted, latin subset, SIL Open Font License)
  assets/img/            photo (AVIF and WebP), Open Graph image, icons
  assets/cv/             the two CVs as PDF
scripts/build.sh         copies site/ to dist/ and adds the canonical URL, robots.txt and sitemap.xml
deploy/nginx/            Nginx config for the host server and for the Docker image
Dockerfile               non-root Nginx image that serves the site at /portfolio/
.github/workflows/ci.yml HTML validation, relative-link check, Docker build and smoke test
```

## Preview locally

```sh
mkdir -p /tmp/preview && ln -sfn "$PWD/site" /tmp/preview/portfolio
python3 -m http.server 8000 --directory /tmp/preview
# open http://localhost:8000/portfolio/
```

## Deploy to a server under /portfolio/

Pick one of the two options. Both keep the other projects on the server untouched.

**Option A: the Nginx that already runs on the server**

```sh
scripts/build.sh http://<server-ip>/portfolio
sudo mkdir -p /var/www/portfolio && sudo cp -R dist/. /var/www/portfolio/
sudo cp deploy/nginx/portfolio.conf deploy/nginx/security-headers.conf /etc/nginx/snippets/
# add `include snippets/portfolio.conf;` inside the existing server { } block
sudo nginx -t && sudo systemctl reload nginx
```

**Option B: Docker**

```sh
docker build --build-arg SITE_URL=http://<server-ip>/portfolio -t portfolio .
docker run -d --name portfolio --restart unless-stopped -p 127.0.0.1:8080:8080 portfolio
# in the server's main Nginx:  location /portfolio/ { proxy_pass http://127.0.0.1:8080; }
```

When a domain is ready, run the build again with the new URL so the canonical link, Open Graph preview and sitemap point to it.

## Updating content

All text lives in `site/index.html`. To replace a CV, overwrite the PDF in `site/assets/cv/` with the same file name. The checkout demo steps are data in `site/assets/js/site.js` (`SCENARIOS`).

## Live site: ahmed-nagi.pro (Caddy)

The live server already runs Caddy in Docker Compose for another app, so the portfolio is one more site block. See `deploy/caddy/portfolio.Caddyfile`.

Update the live site after a change is merged:

```sh
cd ~/portfolio && git pull && OUT_DIR=$HOME/portfolio-www/current sh scripts/build.sh https://ahmed-nagi.pro
```

No Caddy restart is needed for content changes.
