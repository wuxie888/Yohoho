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
# 断点续传：服务器上已经有一截的，只补后面的部分（这台 Mac 往服务器传大文件常断，1.0.2、1.0.3 都断过）；
# 传完用 SHA256 核对整份，对不上就删掉服务器上那份、停下（重跑会从头传）
up() {
  local f="$1" name remote have size
  name="$(basename "$f")"
  remote="/srv/yohoho/dl/$name"
  size="$(stat -f %z "$f")"
  have="$(ssh_ "stat -c %s '$remote' 2>/dev/null || echo 0")"
  if (( have > size )); then ssh_ "rm -f '$remote'"; have=0; fi
  if (( have < size )); then
    if (( have > 0 )); then echo "  接着传 ${name}（已有 $((have / 1048576)) MB，共 $((size / 1048576)) MB）"; else echo "  传 ${name}（$(du -h "$f" | cut -f1)）"; fi
    tail -c +"$((have + 1))" "$f" | ssh_ "cat >> '$remote'" || return 1
  fi
  if [[ "$(ssh_ "sha256sum '$remote' | cut -d' ' -f1")" != "$(shasum -a 256 "$f" | cut -d' ' -f1)" ]]; then
    ssh_ "rm -f '$remote'"
    echo "  ${name} 传上去的和本机的不一样，已删掉服务器上那份，重跑会从头传" >&2
    exit 1
  fi
  (( have == size )) && echo "  已在服务器上：${name}"
  return 0
}
for f in "${pkgs[@]}" ${dmg:+"$dmg"}; do
  up "$f" || { echo "传 $(basename "$f") 时断了，重跑会接着传" >&2; exit 1; }
done
# 清单先传成临时文件再改名，读的人不会读到半个文件
scp_ "$D/latest.json" "$SSH_USER@$SSH_HOST:/srv/yohoho/dl/latest.json.new"
ssh_ "mv /srv/yohoho/dl/latest.json.new /srv/yohoho/dl/latest.json && ls -la /srv/yohoho/dl/"
curl -fsS "https://yohoho.wuxie.space/latest.json" | python3 -I -c 'import json,sys; d=json.load(sys.stdin); print("线上的清单：版本", d["version"], "平台", ", ".join(d["platforms"]))'
