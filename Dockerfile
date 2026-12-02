# Option B: run the portfolio as a small, non-root Nginx container.
#   docker build --build-arg SITE_URL=http://<server-ip>/portfolio -t portfolio .
#   docker run -d --name portfolio --restart unless-stopped -p 127.0.0.1:8080:8080 portfolio
# Then point the server's main Nginx at it:  location /portfolio/ { proxy_pass http://127.0.0.1:8080; }

FROM alpine:3.20 AS build
ARG SITE_URL=""
WORKDIR /src
COPY site ./site
COPY scripts ./scripts
RUN sh scripts/build.sh "$SITE_URL"

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /src/dist /usr/share/nginx/html/portfolio
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
