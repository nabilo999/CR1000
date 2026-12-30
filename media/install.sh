#!/usr/bin/env bash
# Run once on a fresh Ubuntu VM with sudo, from the verified upload folder.
set -euo pipefail
host=${1:?Supply the media DNS hostname}
origins=${2:?Supply exact comma-separated HTTPS website origins}
[[ $host =~ ^[a-z0-9][a-z0-9.-]*\.[a-z]+$ ]]
[[ $origins =~ ^https://[a-z0-9.-]+(,https://[a-z0-9.-]+)*$ ]]
[[ $EUID == 0 && -d clips && -f media/server.cjs && -f SHA256SUMS ]]
sha256sum --check --quiet SHA256SUMS
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y nginx nodejs certbot python3-certbot-nginx
id cr1000 >/dev/null 2>&1 || useradd --system --home-dir /var/lib/cr1000 --shell /usr/sbin/nologin cr1000
install -d -m 755 /srv/cr1000
install -d -m 750 -o root -g cr1000 /srv/cr1000/clips
install -m 644 media/server.cjs /srv/cr1000/server.cjs
install -m 640 -g cr1000 clips/[0-9][0-9][0-9][0-9].mp4 /srv/cr1000/clips/
if [[ ! -d /var/lib/cr1000 ]]; then
  install -d -m 700 -o cr1000 -g cr1000 /var/lib/cr1000
  printf '{"month":"%s","bytes":0}\n' "$(date -u +%Y-%m)" >/var/lib/cr1000/quota.json
  chown cr1000:cr1000 /var/lib/cr1000/quota.json
fi
test -s /var/lib/cr1000/quota.json
cat >/etc/systemd/system/cr1000.service <<UNIT
[Unit]
Description=CR1000 media service
After=network.target
[Service]
User=cr1000
Group=cr1000
Environment=SITE_ORIGINS=$origins
ExecStart=/usr/bin/node /srv/cr1000/server.cjs
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/cr1000
PrivateTmp=true
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable cr1000
systemctl restart cr1000
if [[ ! -e /etc/nginx/sites-enabled/cr1000 ]]; then
  sed "s/MEDIA_HOST/$host/g" media/nginx.conf >/etc/nginx/sites-enabled/cr1000
fi
nginx -t
systemctl reload nginx
echo "Once DNS resolves, issue TLS with sudo certbot --nginx --redirect -d $host"
