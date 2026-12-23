# Windows 桌面管理中心

## 查看故障记录

打开桌面管理中心，展开账号表下的「故障记录」。在搜索框输入网页显示的 12 位编号、平台或错误类型，点击「刷新记录」重新读取。浏览器上报与网站、音源服务、取流各自标记。自动切换会同时标明原平台和实际来源。网页没有查询日志的接口。

管理中心保留网页服务本次启动以来最近 120 条记录，重启后清空。正式服务同时向标准错误写入每分钟最多 120 条以 `MUSIC_DIAG` 开头的结构化事件，由现有 systemd 日志策略管理。需要追溯重启之前的记录时，在主机上通过 `journalctl -u donson-music.service --since '1 day ago' -o cat --grep '^MUSIC_DIAG '` 查询。无需改动全局日志配置。

只记录时间、随机编号、环节、操作、平台、结果、状态码和耗时。不记录用户名、IP、曲名、搜索词、原始路径、平台响应、登录材料和播放凭证。已登录账号每分钟最多上报 8 条浏览器异常。浏览器完全断网或日志超过容量时可能没有对应记录，不能仅凭记录缺失判断平台正常。

管理中心允许站主控制自助注册和下载、创建成员、搜索用户、停用或恢复账号、撤销网站会话。管理页面只显示账号信息和活跃会话数量，不展示密码、歌曲、播放历史、平台 Cookie 或令牌。使用本机配对凭据的人可以管理站点，请保护 Windows 账号。

## 使用

双击「Donson Music 管理中心」。浏览器打开本机页面。页面超过 15 分钟没有执行管理操作会自动失去连接，重新双击即可。点击「退出管理」会关闭本次管理通道。页面中的开关以服务端回执为准，如提示未确认，请先刷新核对。

默认关闭注册。打开后所有访客均可注册。目前没有 SMTP，邮箱只作为登录名，不能用它找回密码。更改邮箱或密码需要重新验证当前密码，之后所有设备退出。停用成员保留其资料，重新启用后需登录。暂停注册不会停用已有用户。

下载默认开启。关闭时在途下载会停止，不影响普通播放。开启后每人只能下载自己的补录文件和自己平台账户获准下载的整曲。不要给多个网站账号共用一份音乐平台授权。

## 首次配对

1. 确认 Windows 已安装 OpenSSH、Node.js 22.16+ 和 PowerShell 7。先通过独立可信渠道核对目标服务器 SSH 主机公钥，确认已记录到当前用户的 `known_hosts`。
2. 在仓库运行 `./desktop/install.ps1 -Server <SSH主机名> -Port 22 -PairOnly`。公钥位于 `%USERPROFILE%\.donson-music\Admin\device_ed25519.pub`。只复制公钥到服务器。不要同步同目录的私钥。安装程序使用当前 Windows 账号的文件访问控制，单独固定服务器主机公钥。
3. 在服务器创建系统用户 `dmusic-control` 和独立主组，锁定密码，使用 `/bin/sh` 和 `/var/lib/donson-music-control` 主目录。主目录与 `.ssh` 目录应归 `root:dmusic-control`，权限 0750。只允许 root 管理 `.ssh/authorized_keys`，归属 `root:dmusic-control`、权限 0640。每台授权设备对应一行，仅将示例末尾替换为实际 Ed25519 公钥。

```text
restrict,command="/usr/bin/python3 -IB /opt/donson-music/current/deploy/control.py" ssh-ed25519 <PUBLIC_KEY> DonsonMusic-desktop
```

4. 加载四个 systemd 单元并启动站点。确认 `/run/donson-music-control/admin.sock` 属于 `dmusic:dmusic-control`，权限 0660。该用户无权读取站点私有目录，不加入站点或 Docker 用户组。管理命令只接受指定操作，不允许交互 shell、端口转发或任意命令。管理套接字无需公网路由。
5. 运行 `./desktop/install.ps1 -Server <SSH主机名> -Port 22`。脚本只读检查通过后创建桌面快捷方式。更换 Node.js 位置后可用 `-NodePath` 指向新程序重新安装。也可单独运行 `node desktop/launch.mjs --verify`，仅输出账号数和策略。

撤销设备时先从服务器移除对应的那一行管理公钥，随后清理该设备的本机配对目录。主机公钥发生变化时，请在核实服务器身份后更新固定记录。不要关闭主机密钥检查。

## 迁移已有设备

在原 Windows 账号下运行 `./desktop/install.ps1 -MigrateFrom <原配对目录> -NodePath <官方签名的node.exe>`。旧版配对通常位于 `%LOCALAPPDATA%\DonsonMusic\Admin`。打包应用可能把目录映射到包内的 LocalCache，使用实际存有四份文件的目录。迁移会逐项核验原有密钥、主机记录和配置，目标目录已有不同配对时会停止。原件保留。

安装程序将官方签名的 Node.js 复制到个人目录 `%USERPROFILE%\.donson-music\Runtime`，不修改系统 PATH。之后应定期使用更新的官方 Node.js 重跑安装。网页源码和图标仍从本项目的 desktop 目录加载。更换快捷方式前会执行只读验证，并在个人目录保留 `shortcut-*.lnk` 备份。恢复旧快捷方式时也要保留原先的配对文件和运行时。不要在新目录文件损坏时自动选用另一套密钥。
