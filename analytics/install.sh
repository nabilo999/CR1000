#!/bin/bash
# Run as root on the existing CR1000 host, from this directory.
set -euo pipefail
test "$EUID" = 0
site=/etc/nginx/sites-enabled/cr1000
grep -q 'server_name media.cr1000.me;' "$site"
grep -q 'location / { return 404; }' "$site"
id cr1000stats >/dev/null 2>&1 || useradd --system --home-dir /var/lib/cr1000-stats --shell /usr/sbin/nologin cr1000stats
install -d -m 755 /opt/cr1000-stats
install -d -m 700 -o cr1000stats -g cr1000stats /var/lib/cr1000-stats
install -m 644 collector.py report.py /opt/cr1000-stats/
install -m 644 configure.py /opt/cr1000-stats/
install -m 644 usage.conf /etc/nginx/snippets/cr1000-stats.conf
printf 'limit_req_zone $binary_remote_addr zone=cr1000_stats:1m rate=5r/s;\n' > /etc/nginx/conf.d/cr1000-stats.conf
for app in collector report; do
    cat > "/etc/systemd/system/cr1000-$app.service" <<UNIT
[Unit]
Description=CR1000 usage $app
After=network.target
[Service]
User=cr1000stats
Group=cr1000stats
UMask=0077
WorkingDirectory=/opt/cr1000-stats
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/var/lib/cr1000-stats
MemoryMax=80M
CPUQuota=25%
Nice=10
UNIT
done
cat >> /etc/systemd/system/cr1000-collector.service <<'UNIT'
ExecStart=/usr/bin/python3 -B collector.py
Restart=on-failure
RestartSec=5
RestrictAddressFamilies=AF_INET
IPAddressDeny=any
IPAddressAllow=localhost
[Install]
WantedBy=multi-user.target
UNIT
cat >> /etc/systemd/system/cr1000-report.service <<'UNIT'
Type=oneshot
EnvironmentFile=-/etc/cr1000-stats.env
ExecStart=/usr/bin/python3 -B report.py --collect
TimeoutStartSec=60
UNIT
cat > /etc/systemd/system/cr1000-report.timer <<'UNIT'
[Unit]
Description=Sample CR1000 availability and export aggregate usage
[Timer]
OnCalendar=*:0/5
AccuracySec=5s
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable cr1000-collector cr1000-report.timer
systemctl restart cr1000-collector cr1000-report.timer
systemctl start cr1000-report
systemctl is-active cr1000-collector cr1000-report.timer
if ! grep -q 'include /etc/nginx/snippets/cr1000-stats.conf;' "$site"; then
    backup=$(mktemp /root/cr1000-nginx-before-stats.XXXXXX)
    cp -p "$site" "$backup"
    echo "Original Nginx configuration saved at $backup"
    sed -i '/location \/ { return 404; }/i\    include /etc/nginx/snippets/cr1000-stats.conf;' "$site"
    if ! nginx -t || ! systemctl reload nginx; then
        cp -p "$backup" "$site"
        exit 1
    fi
else
    nginx -t && systemctl reload nginx
fi
systemctl is-active cr1000
