#!/usr/bin/env bash
# 把 scripts/yohoho-server/ 里的三份配置传到 299 服务器并让它们生效（第一次放官网时用，以后改了配置再跑）：
#   compose.yaml → /srv/yohoho/compose.yaml，Caddyfile → /srv/yohoho/Caddyfile（重建容器 yohoho-dl）
#   yohoho.caddy → /srv/edge/caddy/sites/yohoho.caddy（先检查再让前门重新读配置）
# 用法：bibikey run --wait-for-approval --credential 299云服务器 -- scripts/yohoho-server/setup.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
: "${SSH_HOST:?要通过 BibiKey 运行（见开头的说明）}"
opts=(-o BatchMode=yes -o StrictHostKeyChecking=accept-new -i "$SSH_PRIVATE_KEY")
tar -C "$HERE" -cf - compose.yaml Caddyfile yohoho.caddy | ssh "${opts[@]}" -p "$SSH_PORT" "$SSH_USER@$SSH_HOST" 'set -e
t=$(mktemp -d); tar -xf - -C "$t"
docker run --rm -v "$t/Caddyfile:/c:ro" caddy:2-alpine caddy validate --config /c --adapter caddyfile >/dev/null
mkdir -p /srv/yohoho/www
[ -e /srv/yohoho/www/current ] || { mkdir -p /srv/yohoho/www/r-empty; ln -sfn r-empty /srv/yohoho/www/current; }
install -m 644 "$t/Caddyfile" /srv/yohoho/Caddyfile
install -m 644 "$t/compose.yaml" /srv/yohoho/compose.yaml
cd /srv/yohoho && docker compose up -d --force-recreate dl
cp /srv/edge/caddy/sites/yohoho.caddy "$t/yohoho.caddy.old"
install -m 644 "$t/yohoho.caddy" /srv/edge/caddy/sites/yohoho.caddy
if ! docker exec edge-caddy-1 caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1; then
  install -m 644 "$t/yohoho.caddy.old" /srv/edge/caddy/sites/yohoho.caddy; echo "前门配置检查没过，已换回原来的" >&2; exit 1
fi
docker exec edge-caddy-1 caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
rm -rf "$t"; echo 配置已生效'
