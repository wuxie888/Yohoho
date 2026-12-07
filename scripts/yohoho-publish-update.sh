#!/usr/bin/env bash
# 把打好的更新包、安装包和 latest.json 传到更新服务器（yohoho.wuxie.space，服务器上的 /srv/yohoho/dl）。
# Mac 的由 scripts/yohoho-release-macos.sh 打，Windows、Linux 的由 scripts/yohoho-sign-winlinux.sh 签好放进同一个目录。
# 先传更新包和安装包，最后传 latest.json：清单一换，所有装了 Yohoho 的电脑就会查到这一版，所以它必须最后到。
#
# 用法（服务器的登录信息在 BibiKey 的「299云服务器」里，由它把 SSH_HOST、SSH_PORT、SSH_USER、SSH_PRIVATE_KEY 交给这个脚本）：
#   bibikey run --credential 299云服务器 -- scripts/yohoho-publish-update.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${SSH_HOST:?要通过 BibiKey 运行（见开头的说明）}"
D="$ROOT/target/release/bundle/updater"
ver="$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$D/latest.json")"
pkgs=("$D"/Yohoho_"$ver"_*)
dmg="$(ls "$ROOT"/target/release/bundle/dmg/Yohoho_"$ver"_*.dmg 2>/dev/null || true)"
# 一开始就用钥匙登录一次、开一条共用连接，后面的上传都走这条连接：
# BibiKey 交过来的钥匙文件过一会儿就收回了，传 dmg 要好几分钟，传完再登录会找不到钥匙
cm="$(mktemp -d)"
opts=(-o BatchMode=yes -o ControlPath="$cm/c" -o ControlMaster=no)
ssh -o BatchMode=yes -i "$SSH_PRIVATE_KEY" -p "$SSH_PORT" -o ControlPath="$cm/c" -o ControlMaster=yes -o ControlPersist=30m -fN "$SSH_USER@$SSH_HOST"
trap 'ssh -o ControlPath="$cm/c" -O exit "$SSH_USER@$SSH_HOST" 2>/dev/null; rm -rf "$cm"' EXIT
ssh_() { ssh "${opts[@]}" -p "$SSH_PORT" "$SSH_USER@$SSH_HOST" "$@"; }
scp_() { scp -q "${opts[@]}" -P "$SSH_PORT" "$@"; }
echo "上传 Yohoho ${ver}"
# 服务器上已经有、大小一样的就不再传（上次传到一半断了，重跑时只补没传完的）
for f in "${pkgs[@]}" ${dmg:+"$dmg"}; do
  have="$(ssh_ "stat -c %s /srv/yohoho/dl/$(basename "$f") 2>/dev/null || echo 0")"
  if [[ "$have" == "$(stat -f %z "$f")" ]]; then echo "  已在服务器上：$(basename "$f")"; continue; fi
  echo "  传 $(basename "$f")（$(du -h "$f" | cut -f1)）"
  scp_ "$f" "$SSH_USER@$SSH_HOST:/srv/yohoho/dl/"
done
# 清单先传成临时文件再改名，读的人不会读到半个文件
scp_ "$D/latest.json" "$SSH_USER@$SSH_HOST:/srv/yohoho/dl/latest.json.new"
ssh_ "mv /srv/yohoho/dl/latest.json.new /srv/yohoho/dl/latest.json && ls -la /srv/yohoho/dl/"
curl -fsS "https://yohoho.wuxie.space/latest.json" | python3 -I -c 'import json,sys; d=json.load(sys.stdin); print("线上的清单：版本", d["version"], "平台", ", ".join(d["platforms"]))'
