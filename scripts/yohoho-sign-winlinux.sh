#!/usr/bin/env bash
# 给 GitHub 上打好的 Windows、Linux 安装包签上应用内更新的签名，并写进 latest.json（照原项目的 scripts/release-sign-updates.sh）。
# 在 scripts/yohoho-release-macos.sh 打好 Mac 的包（target/release/bundle/updater/ 里有 latest.json）、
# yohoho-release-winlinux.yml 把 Windows / Linux 的安装包挂到这个标签的 Release 上以后运行：
#
#   1. 用 gh 下载 Release 上的 Windows 安装程序、deb、AppImage
#   2. 和 yohoho-release-winlinux.yml 运行日志里打印的 SHA256（YOHOHO-SHA256 开头的行）对照：下载到的就是 GitHub 的机器上打出来、检查过的那份
#   3. 本机签名（私钥 ../keys/updater.key，密码在钥匙串「Yohoho updater signing key」；GitHub 的机器上没有私钥）
#   4. 安装包和 .sig 放进 target/release/bundle/updater/，latest.json 加上 windows-x86_64-nsis、linux-x86_64-appimage、linux-x86_64-deb
#      （Tauri 读 latest.json 时先整体校验，哪一项坏了所有平台都查不到更新，写完用公钥核对每一个签名）
# 然后用 scripts/yohoho-publish-update.sh 传到更新服务器。
#
# 用法：scripts/yohoho-sign-winlinux.sh <标签，比如 v1.0.2> [--run <yohoho-release-winlinux.yml 的运行编号>]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="wuxie888/Yohoho"
TAG="${1:?用法：yohoho-sign-winlinux.sh <标签> [--run <编号>]}"
shift
RUN=""
[[ "${1:-}" == "--run" ]] && RUN="${2:?--run 后面要写运行编号}"
VER="${TAG#v}"
CONF="$ROOT/apps/desktop/src-tauri/tauri.yohoho.conf.json"
CONF_VER="$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$CONF")"
[[ "$VER" == "$CONF_VER" ]] || { echo "标签 $TAG 和 tauri.yohoho.conf.json 的版本 $CONF_VER 对不上" >&2; exit 1; }
D="$ROOT/target/release/bundle/updater"
[[ -f "$D/latest.json" ]] || { echo "先用 scripts/yohoho-release-macos.sh 打好 Mac 的包（要有 $D/latest.json）" >&2; exit 1; }
[[ "$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$D/latest.json")" == "$VER" ]] || { echo "$D/latest.json 不是 $VER 的" >&2; exit 1; }

WIN="Yohoho_${VER}_x64-setup.exe"
DEB="Yohoho_${VER}_amd64.deb"
APPIMAGE="Yohoho_${VER}_amd64.AppImage"
DL="$ROOT/target/release/winlinux-$VER"
mkdir -p "$DL"
# 三个一起下，断了重跑能接着下（gh release download 很慢也不能续传）；下到的对不对由下面的 SHA256 把关
echo "下载 $TAG 上的安装包 …"
pids=()
for f in "$WIN" "$DEB" "$APPIMAGE"; do
  # 大文件下到一半常断（HTTP/2 PROTOCOL_ERROR，curl 自己的 --retry 不管这种），断了就接着下，最多 20 次
  (for _ in $(seq 20); do curl -fsSL --http1.1 --retry 5 -C - -o "$DL/$f" "https://github.com/$REPO/releases/download/$TAG/$f" && exit 0; sleep 3; done; exit 1) &
  pids+=($!)
done
for p in "${pids[@]}"; do wait "$p" || { echo "下载没成功，重跑会接着下" >&2; exit 1; }; done

# ---------- 对照 SHA256 ----------
if [[ -z "$RUN" ]]; then
  RUN="$(gh run list --repo "$REPO" --workflow yohoho-release-winlinux.yml --status success --limit 10 --json databaseId,headBranch --jq "[.[] | select(.headBranch == \"$TAG\")][0].databaseId")"
  [[ -n "$RUN" && "$RUN" != null ]] || { echo "找不到用 $TAG 打包成功的 yohoho-release-winlinux.yml（用 --run 指定）" >&2; exit 1; }
fi
logs="$(gh run view "$RUN" --repo "$REPO" --log | grep -o 'YOHOHO-SHA256 [0-9a-f]\{64\}  [^ ]*' | sort -u)"
for f in "$WIN" "$DEB" "$APPIMAGE"; do
  want="$(awk -v n="$f" '$3 == n { print $2 }' <<<"$logs" | head -1)"
  have="$(shasum -a 256 "$DL/$f" | cut -d' ' -f1)"
  [[ -n "$want" && "$want" == "$have" ]] || { echo "$f 的 SHA256 和运行 $RUN 的日志对不上（日志：${want:-没有}，下载到的：$have）" >&2; exit 1; }
  echo "  ✓ $f 和运行 $RUN 打出来的一样"
done

# ---------- 签名 ----------
key="${YOHOHO_UPDATER_KEY:-$ROOT/../keys/updater.key}"
[[ -f "$key" ]] || { echo "没有更新签名私钥 $key" >&2; exit 1; }
pw="$(security find-generic-password -a yohoho -s 'Yohoho updater signing key' -w)"
for f in "$WIN" "$DEB" "$APPIMAGE"; do
  cp "$DL/$f" "$D/$f"
  rm -f "$D/$f.sig"
  (cd /tmp && TAURI_SIGNING_PRIVATE_KEY_PASSWORD="$pw" npx -y @tauri-apps/cli@2 signer sign -f "$key" --app-version "$VER" "$D/$f" >/dev/null)
  python3 -I "$ROOT/scripts/check-update-sig.py" "$D/$f" "$VER" "$CONF"
done
unset pw

# ---------- latest.json ----------
python3 -I - "$D" "$WIN" "$DEB" "$APPIMAGE" <<'PY'
import json, os, sys
d, win, deb, appimage = sys.argv[1:]
p = os.path.join(d, "latest.json")
j = json.load(open(p, encoding="utf-8"))
base = j["platforms"]["darwin-aarch64"]["url"].rsplit("/", 1)[0]
def entry(f):
    return {"url": f"{base}/{f}", "signature": open(os.path.join(d, f + ".sig"), encoding="utf-8").read().strip()}
# Tauri 先找「系统-芯片-安装方式」，没有再找「系统-芯片」
j["platforms"].update({
    "windows-x86_64-nsis": entry(win),
    "windows-x86_64": entry(win),
    "linux-x86_64-appimage": entry(appimage),
    "linux-x86_64-deb": entry(deb),
    "linux-x86_64": entry(appimage),
})
json.dump(j, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("latest.json：版本 " + j["version"] + "，平台 " + ", ".join(j["platforms"]))
PY
