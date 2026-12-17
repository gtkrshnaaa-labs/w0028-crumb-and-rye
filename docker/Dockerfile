FROM nginxinc/nginx-unprivileged:1.29-alpine

LABEL org.opencontainers.image.title="Crumb & Rye Bakery"
LABEL org.opencontainers.image.description="Design stock bakery site with bread and pastry catalogue, bake times, visit details, journal, and a bread basket tray."

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

COPY --chown=101:101 index.html /usr/share/nginx/html/index.html
COPY --chown=101:101 pages /usr/share/nginx/html/pages
COPY --chown=101:101 assets /usr/share/nginx/html/assets
COPY --chown=101:101 src /usr/share/nginx/html/src

USER 101
EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
