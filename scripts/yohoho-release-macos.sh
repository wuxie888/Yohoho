#!/usr/bin/env bash
# 打 Yohoho 的 macOS 安装包（arm64 的 dmg）：准备附带程序 → 编译出 Yohoho.app → 用 dmgbuild 做成 dmg → 检查。
#
# 照原项目的 scripts/build-release.sh 写，但不改它（以后合并原项目的更新不冲突）。区别：
# - 编译时叠上 Yohoho 的配置 apps/desktop/src-tauri/tauri.yohoho.conf.json（名字、Bundle ID、图标）
# - dmg 用 apps/desktop/src-tauri/dmg-yohoho/ 的背景图，卷名和文件名是 Yohoho
# - 签名：钥匙串里有自己的 Developer ID 证书时设 YOHOHO_SIGN_IDENTITY="Developer ID Application: …" 用它签、
#   再按 build-release.sh 的做法交给 Apple 公证（还没写，等有证书再加）；不设就只做本地签名，
#   下载的人第一次打开要到「系统设置 › 隐私与安全性」里点「仍要打开」
#   （不能像原脚本那样自动挑钥匙串里第一张 Developer ID 证书：这台电脑上有别人的、已经吊销的证书）
#
# 用法：scripts/yohoho-release-macos.sh
# 需要：Rust、Node（apps/desktop 里 npm ci 过）、Python 3.11 以上（dmgbuild 要求；用 PYTHON=<路径> 指定）、
#       pkg-config（准备附带程序时从源码编 aria2、libmpv 要用，见 fetch-sidecars.sh）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CARGO_DIR="${CARGO_HOME:-$HOME/.cargo}"
TAURI_DIR="$ROOT/apps/desktop/src-tauri"
NAME="Yohoho"

# 编译时去掉本机路径（同 build-release.sh：程序里不留打包人的用户名和目录）
remaps=("$HOME=~")
for d in "$CARGO_DIR"/registry/src/*/; do
  [[ -d "$d" ]] && remaps+=("${d%/}=/cargo/registry")
done
[[ -d "$CARGO_DIR/git/checkouts" ]] && remaps+=("$CARGO_DIR/git/checkouts=/cargo/git")
remaps+=("$ROOT=/yohoho")
rust_flags=()
c_flags=()
for r in "${remaps[@]}"; do
  rust_flags+=("--remap-path-prefix=$r")
  c_flags+=("-ffile-prefix-map=$r")
done
CARGO_ENCODED_RUSTFLAGS="$(IFS=$'\x1f'; echo "${rust_flags[*]}")"
export CARGO_ENCODED_RUSTFLAGS
export CFLAGS="${CFLAGS:-} ${c_flags[*]}"
export CXXFLAGS="${CXXFLAGS:-} ${c_flags[*]}"
# 1.0 起最低 macOS 12.3（搜画面链接的 ONNX Runtime 要求，同 build-release.sh）
export MACOSX_DEPLOYMENT_TARGET="${MACOSX_DEPLOYMENT_TARGET:-12.3}"

identity="${YOHOHO_SIGN_IDENTITY:--}"
echo "签名：$([[ "$identity" == "-" ]] && echo "只做本地签名，不公证" || echo "$identity")"

"$ROOT/scripts/fetch-sidecars.sh"
(cd "$TAURI_DIR" && npx -y @tauri-apps/cli@2 build --config tauri.release.conf.json --config tauri.yohoho.conf.json --bundles app)

app="$ROOT/target/release/bundle/macos/$NAME.app"
[[ -d "$app" ]] || { echo "没找到编译出来的 $app" >&2; exit 1; }
if [[ "$identity" != "-" ]]; then
  "$ROOT/scripts/sign-macos.sh" "$app" "$identity"
else
  xattr -dr com.apple.quarantine "$app" 2>/dev/null || true
fi

# ---------- dmg ----------
# Yohoho 自己的版本号写在 tauri.yohoho.conf.json（和 Captae 的 0.x 分开，从 1.0.0 开始）
ver="$(plutil -extract version raw -o - "$TAURI_DIR/tauri.yohoho.conf.json")"
arch="$(uname -m)"
[[ "$arch" == arm64 ]] && arch=aarch64
dmg="$ROOT/target/release/bundle/dmg/${NAME}_${ver}_${arch}.dmg"
DMG_SRC="$TAURI_DIR/dmg-yohoho"
venv="$ROOT/target/dmgbuild-venv"
req_sum="$(shasum -a 256 "$DMG_SRC/requirements.txt" | awk '{print $1}')"
if [[ ! -x "$venv/bin/dmgbuild" || "$(cat "$venv/requirements.sha256" 2>/dev/null)" != "$req_sum" ]]; then
  rm -rf "$venv"
  "${PYTHON:-python3.12}" -m venv "$venv"
  "$venv/bin/pip" install --quiet --disable-pip-version-check --require-hashes --only-binary :all: --no-deps -r "$DMG_SRC/requirements.txt"
  echo "$req_sum" >"$venv/requirements.sha256"
fi
mkdir -p "$(dirname "$dmg")"
rm -f "$dmg"
"$venv/bin/dmgbuild" -s "$DMG_SRC/settings.py" -D app="$app" -D dir="$DMG_SRC" "$NAME" "$dmg"
if [[ "$identity" != "-" ]]; then
  codesign --force --timestamp --sign "$identity" "$dmg"
fi

# ---------- 应用内更新用的包 ----------
# 打包好的 app 原样打成 tar.gz（同 build-release.sh：不带 ._ 文件和扩展属性，先查硬链接），用 Yohoho 的更新私钥签名，
# 用 tauri.yohoho.conf.json 里的公钥核对一遍，再写 latest.json。上传用 scripts/yohoho-publish-update.sh
updater_dir="$ROOT/target/release/bundle/updater"
tgz="$updater_dir/${NAME}_${ver}_${arch}.app.tar.gz"
key="${YOHOHO_UPDATER_KEY:-$ROOT/../keys/updater.key}"
if [[ -f "$key" ]]; then
  if [[ -n "$(find "$app" -type f -links +1 -print -quit)" ]]; then
    echo "$NAME.app 里有硬链接，更新插件解不开" >&2
    exit 1
  fi
  mkdir -p "$updater_dir"
  rm -f "$tgz" "$tgz.sig" "$updater_dir/latest.json"
  (cd "$(dirname "$app")" && COPYFILE_DISABLE=1 tar --no-mac-metadata -czf "$tgz" "$(basename "$app")")
  pw="$(security find-generic-password -a yohoho -s 'Yohoho updater signing key' -w)"
  (cd /tmp && TAURI_SIGNING_PRIVATE_KEY_PASSWORD="$pw" npx -y @tauri-apps/cli@2 signer sign -f "$key" --app-version "$ver" "$tgz" >/dev/null)
  unset pw
  python3 -I "$ROOT/scripts/check-update-sig.py" "$tgz" "$ver" "$TAURI_DIR/tauri.yohoho.conf.json"
  base="$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["plugins"]["updater"]["endpoints"][0].rsplit("/",1)[0])' "$TAURI_DIR/tauri.yohoho.conf.json")"
  python3 -I - "$updater_dir" "$ver" "$base" "$(basename "$tgz")" "$ROOT/apps/desktop/release-notes/$ver.json" <<'PY'
import datetime, json, os, sys
d, ver, base, pkg, notes_file = sys.argv[1:]
notes = ""
if os.path.exists(notes_file):
    n = json.load(open(notes_file, encoding="utf-8"))
    if n.get("version") != ver or not n["notes"].get("zh-CN"):
        sys.exit("更新说明的版本号不对，或者没有简体中文")
    notes = json.dumps(n["notes"], ensure_ascii=False, separators=(",", ":"))
sig = open(os.path.join(d, pkg + ".sig"), encoding="utf-8").read().strip()
entry = {"url": f"{base}/{pkg}", "signature": sig}
out = {
    "version": ver,
    "notes": notes,
    "pub_date": datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
    # 现在只发 macOS（Apple 芯片）。Tauri 先找「系统-芯片-安装方式」，没有再找「系统-芯片」，两个都写上
    "platforms": {"darwin-aarch64-app": entry, "darwin-aarch64": entry},
}
json.dump(out, open(os.path.join(d, "latest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("latest.json：版本 " + ver)
PY
  echo "更新包：${tgz}（$(du -h "$tgz" | cut -f1)）"
else
  echo "没有更新签名私钥（${key}），不打应用内更新用的包"
fi

# ---------- 检查 ----------
rc=0
check() { if eval "$2"; then echo "  ✓ $1"; else echo "  ✗ $1" >&2; rc=1; fi; }
plist="$app/Contents/Info.plist"
echo "检查 ${app}"
check "名字是 $NAME" '[[ "$(plutil -extract CFBundleName raw -o - "$plist")" == "$NAME" ]]'
check "版本是 $ver" '[[ "$(plutil -extract CFBundleShortVersionString raw -o - "$plist")" == "$ver" ]]'
check "Bundle ID 是 app.yohoho.desktop" '[[ "$(plutil -extract CFBundleIdentifier raw -o - "$plist")" == "app.yohoho.desktop" ]]'
check "最低系统 12.3" '[[ "$(plutil -extract LSMinimumSystemVersion raw -o - "$plist")" == "12.3" ]]'
for b in captae ffmpeg ffprobe aria2c deno; do
  check "附带 $b" '[[ -x "$app/Contents/MacOS/$b" ]]'
done
check "附带播放器 libmpv" '[[ -f "$app/Contents/Frameworks/libmpv.2.dylib" ]]'
check "附带 yt-dlp" '[[ -x "$app/Contents/Resources/yt-dlp/yt-dlp_macos" ]]'
check "附带浏览器插件（Yohoho）" 'grep -q "\"name\": \"Yohoho\"" "$app/Contents/Resources/extension/manifest.json"'
check "附带许可证" '[[ -f "$app/Contents/Resources/LICENSE" && -d "$app/Contents/Resources/licenses" ]]'
check "签名完整" 'codesign --verify --deep --strict "$app" 2>/dev/null'
check "程序里没有本机主目录的路径" '! grep -rqa "$HOME" "$app/Contents/MacOS/"'
check "命令行能运行" '"$app/Contents/MacOS/captae" --help >/dev/null 2>&1'
echo
echo "打好了：${dmg}（$(du -h "$dmg" | cut -f1)）"
exit $rc
