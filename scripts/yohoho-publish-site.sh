#!/usr/bin/env bash
# 把官网（apps/desktop 里 npm run build:site 打出来的 dist-site/）传到 299 服务器的 /srv/yohoho/www：
# 传成新的 r-<时间>/，传完再把 current 指过去（一下子换好），只留最近 3 份
# 第一次放官网前先跑 scripts/yohoho-server/setup.sh
# 用法：bibikey run --wait-for-approval --credential 299云服务器 -- scripts/yohoho-publish-site.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${SSH_HOST:?要通过 BibiKey 运行（见开头的说明）}"
SITE="$ROOT/apps/desktop/dist-site"
[[ -f "$SITE/index.html" && -f "$SITE/demo/index.html" ]] || { echo "先在 apps/desktop 里 npm run build:site" >&2; exit 1; }
r="r-$(date +%Y%m%d-%H%M%S)"
opts=(-o BatchMode=yes -o StrictHostKeyChecking=accept-new -i "$SSH_PRIVATE_KEY")
echo "传官网 ${r}（$(du -sh "$SITE" | cut -f1)）"
COPYFILE_DISABLE=1 tar -C "$SITE" --no-mac-metadata --no-xattrs -czf - . | ssh "${opts[@]}" -p "$SSH_PORT" "$SSH_USER@$SSH_HOST" "set -e
cd /srv/yohoho/www
mkdir $r; tar -xzf - -C $r; chmod -R a+rX $r
ln -sfn $r current.tmp; mv -T current.tmp current
rm -rf r-empty; ls -d r-[0-9]* | sort | head -n -3 | xargs -r rm -rf
echo 已换到 ${r}"
