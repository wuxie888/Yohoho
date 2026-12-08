#!/usr/bin/env python3
"""给 Windows、Linux 打 Yohoho 的包：把原项目的打包、检查脚本改成 Yohoho 的版本，放到 target/yohoho-scripts/ 下再运行。

原项目的 scripts/build-release-windows.ps1、build-release-linux.sh 和两个检查脚本写死了 Captae（安装包名、/usr/lib/Captae、
注册表里的名字、tauri.conf.json 的版本、GitHub 上的更新地址）。不直接改它们（以后合并原项目的更新不冲突），
每次打包前在这里按下面的替换表生成一份；替换表里哪一条在原文里找不到就停下——说明原项目改了脚本，要回来对一下。

同时生成 apps/desktop/src-tauri/windows-yohoho/（NSIS 安装钩子：数据目录、插件宿主的注册表键换成 Yohoho 的）。

用法：
  python3 scripts/yohoho-gen-winlinux.py
  Linux：  bash target/yohoho-scripts/build-release-linux.sh [--install-deps]
  Windows：powershell -ExecutionPolicy Bypass -File target\\yohoho-scripts\\build-release-windows.ps1 [-InstallTauriCli]
GitHub 上由 .github/workflows/yohoho-release-winlinux.yml 运行。
"""
import os
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "target" / "yohoho-scripts"
TAURI = ROOT / "apps" / "desktop" / "src-tauri"
UPDATE_URL = "https://yohoho.wuxie.space/latest.json"

# 生成的脚本放在 target/yohoho-scripts/，比原来深一层：仓库根目录要往上找两层
LINUX_ROOT = ('ROOT="$(cd "$(dirname "$0")/.." && pwd)"', 'ROOT="$(cd "$(dirname "$0")/../.." && pwd)"')
WIN_ROOT = ("$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path", "$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\\..')).Path")

RULES = {
    "build-release-linux.sh": [
        LINUX_ROOT,
        ("--config tauri.release.linux.conf.json", "--config tauri.release.linux.conf.json --config tauri.yohoho.conf.json --config tauri.yohoho.linux.conf.json"),
        ('"$TAURI_DIR/tauri.conf.json")"', '"$TAURI_DIR/tauri.yohoho.conf.json")"'),
        ("Captae_${ver}", "Yohoho_${ver}"),
        ("usr/lib/Captae", "usr/lib/Yohoho"),
        ('"$ROOT/scripts/check-bundle-linux.sh"', '"$ROOT/target/yohoho-scripts/check-bundle-linux.sh"'),
    ],
    "check-bundle-linux.sh": [
        LINUX_ROOT,
        ("src-tauri/tauri.conf.json", "src-tauri/tauri.yohoho.conf.json"),
        ("lib/Captae", "lib/Yohoho"),
        # 命令行 captae 报的是核心库的版本（和 Yohoho 的 1.x 不一样），只看能不能跑
        ('check_tool captae "$L/captae" --help "Captae $want_ver"', 'check_tool captae "$L/captae" --help ""'),
        ("https://github.com/sol1560/Captae/releases/latest/download/latest.json", UPDATE_URL),
        ("Captae.desktop", "Yohoho.desktop"),
        ("app.captae.desktop.metainfo.xml", "app.yohoho.desktop.metainfo.xml"),
        ('== captae ]]; then pass "包名 captae"', '== yohoho ]]; then pass "包名 yohoho"'),
        # 主程序叫 yohoho（tauri.yohoho.linux.conf.json 的 mainBinaryName）
        ('MAIN_BIN="captae-desktop"', 'MAIN_BIN="yohoho"'),
        ("! -path './usr/bin/captae-desktop'", "! -path './usr/bin/yohoho'"),
        # Yohoho 的图标、字标和奶蛙插图（apps/desktop/src/assets/brand/）也是正式界面要用的图
        ('allowed="$(ls "$ROOT/apps/desktop/src/assets/img/onboarding/" 2>/dev/null | sed -E \'s/\\.[a-z]+$//\')"',
         'allowed="$(find "$ROOT/apps/desktop/src/assets/img/onboarding" "$ROOT/apps/desktop/src/assets/brand" -type f 2>/dev/null | xargs -n1 basename | sed -E \'s/\\.[a-z]+$//\')"'),
        ('pass "图片只有上手引导的剧照"', 'pass "图片只有上手引导的剧照和 Yohoho 的品牌图"'),
    ],
    "build-release-windows.ps1": [
        WIN_ROOT,
        ("Join-Path $PSScriptRoot 'fetch-sidecars-windows.ps1'", "Join-Path $Root 'scripts\\fetch-sidecars-windows.ps1'"),
        ("'--config', 'tauri.release.windows.conf.json'", "'--config', 'tauri.release.windows.conf.json', '--config', 'tauri.yohoho.conf.json', '--config', 'tauri.yohoho.windows.conf.json'"),
        ("'src-tauri\\tauri.conf.json'", "'src-tauri\\tauri.yohoho.conf.json'"),
        ("Captae_${ver}", "Yohoho_${ver}"),
    ],
    "check-bundle-windows.ps1": [
        WIN_ROOT,
        ("Join-Path $PSScriptRoot 'fetch-sidecars-windows.ps1'", "Join-Path $Root 'scripts\\fetch-sidecars-windows.ps1'"),
        ("apps\\desktop\\src-tauri\\tauri.conf.json", "apps\\desktop\\src-tauri\\tauri.yohoho.conf.json"),
        ("CurrentVersion\\Uninstall\\Captae'", "CurrentVersion\\Uninstall\\Yohoho'"),
        ("'HKCU:\\Software\\Captae contributors\\Captae'", "'HKCU:\\Software\\Yohoho contributors\\Yohoho'"),
        ("Check-Tool 'captae' (Join-Path $D 'captae.exe') '--help' \"Captae $wantVer\"", "Check-Tool 'captae' (Join-Path $D 'captae.exe') '--help' ''"),
        ("https://github.com/sol1560/Captae/releases/latest/download/latest.json", UPDATE_URL),
        ("GetFolderPath('Programs')) 'Captae'", "GetFolderPath('Programs')) 'Yohoho'"),
        # 主程序叫 Yohoho.exe（tauri.yohoho.conf.json 的 mainBinaryName）
        ("captae-desktop.exe", "Yohoho.exe"),
        ("Get-ChildItem -ErrorAction SilentlyContinue (Join-Path $Root 'apps\\desktop\\src\\assets\\img\\onboarding') | ForEach-Object { $_.BaseName }",
         "Get-ChildItem -File -Recurse -ErrorAction SilentlyContinue (Join-Path $Root 'apps\\desktop\\src\\assets\\img\\onboarding'), (Join-Path $Root 'apps\\desktop\\src\\assets\\brand') | ForEach-Object { $_.BaseName }"),
    ],
}

# 安装前结束附带程序的脚本：桌面端主程序现在叫 Yohoho.exe，1.0.2 以前叫 captae-desktop.exe（升级时可能还开着旧的），两个都认
STOP_RULES = [
    ("($p.Name -ieq 'captae-desktop.exe')", "(($p.Name -ieq 'Yohoho.exe') -or ($p.Name -ieq 'captae-desktop.exe'))"),
    ("$p.ProcessName -ne 'captae-desktop'", "$p.ProcessName -ne 'Yohoho' -and $p.ProcessName -ne 'captae-desktop'"),
]

# NSIS 安装钩子：Yohoho 的数据目录是 %LOCALAPPDATA%\Yohoho（crates/captae-core/src/brand.rs 的 DIR_APP），插件宿主是 app.yohoho.bridge
HOOK_RULES = [
    ("NativeMessagingHosts\\app.captae.bridge", "NativeMessagingHosts\\app.yohoho.bridge"),
    ('"$LOCALAPPDATA\\Captae\\data"', '"$LOCALAPPDATA\\Yohoho\\data"'),
    ('"$LOCALAPPDATA\\Captae"', '"$LOCALAPPDATA\\Yohoho"'),
]


def patch(text: str, rules, name: str) -> str:
    for old, new in rules:
        if old not in text:
            sys.exit(f"{name} 里找不到要替换的「{old}」：原项目改了这个文件，对一下 scripts/yohoho-gen-winlinux.py 的替换表")
        text = text.replace(old, new)
    return text


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, rules in RULES.items():
        raw = (ROOT / "scripts" / name).read_bytes()
        bom = raw.startswith(b"\xef\xbb\xbf")  # PowerShell 5.1 要带 BOM 的 UTF-8
        text = patch(raw.decode("utf-8-sig"), rules, name)
        dst = OUT / name
        dst.write_bytes((b"\xef\xbb\xbf" if bom else b"") + text.encode("utf-8"))
        if name.endswith(".sh"):
            os.chmod(dst, 0o755)
        print(f"  {dst.relative_to(ROOT)}")
    hooks = TAURI / "windows-yohoho"
    hooks.mkdir(exist_ok=True)
    nsh = (TAURI / "windows" / "installer-hooks.nsh").read_bytes()
    bom = nsh.startswith(b"\xef\xbb\xbf")
    text = patch(nsh.decode("utf-8-sig"), HOOK_RULES, "windows/installer-hooks.nsh")
    (hooks / "installer-hooks.nsh").write_bytes((b"\xef\xbb\xbf" if bom else b"") + text.encode("utf-8"))
    ps = (TAURI / "windows" / "stop-helpers.ps1").read_bytes()
    bom = ps.startswith(b"\xef\xbb\xbf")
    text = patch(ps.decode("utf-8-sig"), STOP_RULES, "windows/stop-helpers.ps1")
    (hooks / "stop-helpers.ps1").write_bytes((b"\xef\xbb\xbf" if bom else b"") + text.encode("utf-8"))
    print(f"  {hooks.relative_to(ROOT)}/")


if __name__ == "__main__":
    main()
