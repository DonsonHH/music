# 自托管

Node 进程默认只在本机监听。首次启动前可设置以下环境变量。凭证和私人曲库应由服务账号单独保管，放在静态目录和版本目录之外。

| 变量 | 用途 |
| --- | --- |
| `PORT` | 本机监听端口，默认 37820 |
| `MUSIC_USERNAME` | 站主用户名，默认 owner |
| `MUSIC_PASSWORD` | 随机高熵密码，至少 12 字节。未设置密码或摘要时，首次启动自动生成 |
| `MUSIC_PASSWORD_SHA256` | 可选的 64 位十六进制 SHA-256 摘要，优先于明文配置。仅用于随机高熵密钥 |
| `MUSIC_DATA_DIR` | 永久保存曲目数据、站主歌单和上传文件。默认项目下的 private |
| `MUSIC_DL_URL` | 访客匿名音源，默认 http://127.0.0.1:37783/music |
| `MUSIC_OWNER_DL_URL` | 站主专用音源，默认 http://127.0.0.1:37784/music |
| `MUSIC_OWNER_SOCKET` | 设置后，站主请求只经此 Unix 套接字访问独立音源。不可用时不会降级到 TCP |
| `MUSIC_OWNER_DL_SESSION` | 仅供站主解析器使用的上游服务会话。平台授权请在站主的音乐平台设置中完成 |
| `MUSIC_MEMBER_BROKER` | Linux 成员音源管理进程的 Unix 套接字。未配置时不会回退到站主或访客实例 |
| `MUSIC_CONTROL_SOCKET` | 可选的本机管理套接字。仅允许专用的桌面管理用户访问 |
| `MUSIC_ORIGIN` | 对外使用的 HTTPS 源，例如 https://music.example.com，不带结尾斜杠 |

## 音源隔离

从 go-music-dl 发布页取得[访客版 v1.1.11](https://github.com/guohuiyuan/go-music-dl/releases/tag/v1.1.11) 和[私人版 v1.1.12](https://github.com/guohuiyuan/go-music-dl/releases/tag/v1.1.12)。个人开发机可以用两个独立进程，各使用独立工作目录。请勿用同一个进程的两个地址，或两个进程共享同一份配置。只在受信任的开发环境使用桌面模式的本机 TCP 接口。

```sh
mkdir -p private/visitor/data/downloads private/owner/data/downloads
(cd private/visitor && music-dl web --desktop --no-browser --port 37783) &
(cd private/owner && music-dl web --desktop --no-browser --port 37784) &
```

桌面模式面向本机使用。网关只能转发给 Node 站点，不能直接转发到音源服务。站点通过受限接口访问音源，在线播放实时取流。手动下载调用平台原生附件接口，不设置 save_local。必须使用本站专用的干净实例，确保上游没有配置 WebDAV 或其他自动上传目标。上游可能自行记录查询，请限制日志访问。共享给访客的实例应保持匿名，不要录入私人会员凭据。

### Linux 服务器

参考 `deploy/` 的四个 systemd 单元。生产建议将站主解析器放到单独的网络命名空间。示例用已有的 Docker Python 3.12 slim 镜像在容器内运行私有解析器。容器不发布端口。Python 只在容器内将 Unix 套接字转发给其内部回环地址，挂载独立状态目录，无权访问访客数据目录。

1. 准备互不共用的系统用户 `dmusic`、`dmusic-src`、`dmusic-owner`，分别拥有 `/var/lib/donson-music`、`/var/lib/donson-music-source` 和 `/var/lib/donson-music-owner`，目录权限 0700。两个音源目录都要预建 `data/downloads`。
2. 将 Linux ARM64 的 `music-dl` 和上游 LICENSE 按版本分别放在 `.cache/release/1.1.11/` 和 `.cache/release/1.1.12/`。也可用 `MUSIC_DL_BIN` 与 `MUSIC_PRIVATE_DL_BIN` 分别指定访客与私人二进制，各自目录应包含对应的 LICENSE。发布机安装开发依赖后运行 `node test/packed-client.mjs` 和 `python deploy/pack.py --minify`。打包工具仅在构建时使用固定版本的 esbuild，服务端无需安装编译器。无开发工具时可运行 `python deploy/pack.py` 打包未精简源码。请使用全新发布目录，避免旧的编译文件残留。运行时核对输入指纹和预压缩字节。校验清单后将应用目录链接为 `/opt/donson-music/current`。其他架构需要替换为对应的官方文件和校验值。
3. 在 root 专属的 `/etc/donson-music-owner.env` 设置 `RESOLVER_USER` 为站主解析器 UID 和网站 GID 组成的数字对，形如 `1003:1001`。将 `RESOLVER_IMAGE` 设为经过核验的本机 Python 镜像 ID。确保镜像有 CA 根证书。启动后检查套接字属于该用户和组，权限为 0660。
4. 成员音源单独使用无登录权限的 `dmusic-member` 系统用户和同名主组。管理进程使用宿主机 Docker 启动固定镜像，每个实例仅挂载自己的目录和套接字。禁止把 Docker 套接字授予网站进程或其他网站。请按[桌面配对指南](desktop.md)建立独立的 `dmusic-control` 用户和组，再启动网站。
5. 站点的 `/etc/donson-music.env` 设置独立站主账号和随机密码。修改示例域名，加载单元并启用主服务。访客服务不配置任何平台账号。只把网站本身接到 HTTPS 入口。不要共享、同步或发布任一实例的授权状态目录。

扫码密钥留在服务端并绑定本次网站账号会话。浏览器只能取得二维码、短期请求编号和过滤后的状态。断开平台会清除该平台在服务器上的授权，平台本身的设备授权仍以官方 App 为准。可用音质由上游报告，未报告不等于完全不可播放。对涉及账号的故障，请勿将请求原文、响应、日志或二维码贴到公开 issue。

### 容量与恢复

私人解析器使用 `bin/private/music-dl`，访客使用 `bin/music-dl`。从旧的单版本布局迁移前，备份站主服务单元、发布目录和私有数据，先在隔离目录验证新旧解析器均能读取测试库。等播放和扫码结束且成员实例均已退出，再同步切换发布链接与站主单元，执行 `systemctl daemon-reload` 并仅重启站主、成员管理和网页服务。回退时一同恢复发布链接和对应的站主单元，重新加载并重启同一组服务。保留当前账号数据，核对两个私人套接字、绑定状态及访客进程。

成员实例首次请求时启动，同一时间最多运行 4 个，每个限制 240 MiB、0.65 个 CPU，空闲约 4 分钟自动退出。达到上限时可以提前回收空闲超过 15 秒的实例，仍然繁忙时会返回不可用提示。站主和访客实例分别常驻。正式开放注册前要根据服务器内存、上游负载和磁盘空间重新评估并发容量。成员补录单文件上限 200 MiB，每人合计 512 MiB，保留 4 GiB 文件系统空间。网络入口可能另有限制。

站点数据目录保留 `accounts.json`、`accounts.initialized`、站主曲库和文件、`members/<id>` 下的个人资料。每个账号的 `recent.json` 只记最近播放的曲目信息。音源授权存放在对应的独立实例目录下。请定期备份这些目录、站点配置和受限管理公钥，限制备份访问。切换版本前先在独立数据目录进行验证。不要同时让两个站点进程写入相同账号库。回退到仅支持旧站主摘要的版本前，须确认账号改密状态，否则旧密码可能重新有效。

## 反向代理

使用 HTTPS，保留 Host、Origin 和 Range，确保网关覆盖 X-Forwarded-Proto 以及用于限流的 CF-Connecting-IP。不要信任客户端自行提供的代理头。登录后使用仅限当前主机的 Secure、HttpOnly Cookie。HTML、曲库、音频、歌词和身份接口禁止共享缓存，访问日志应排除查询字符串。音频请求可能包含短期单曲播放凭证。

切换新版本前，备份整个数据目录及环境配置。确认没有老页面依赖失效资源，复测匿名列表、登录、拖动和退出。应用重启将结束现有会话。接入网络音源前请确认相关平台条款与公开播放权限。即使歌名、歌手相同，不同平台仍可能提供不同版本。

## 单独发布网页服务

三个音源单元独立管理，网页单元只声明 `Wants` 和 `After`。更新这四个单元后执行 `systemctl daemon-reload`，确认没有从属重启关系。仅网页有变动时单独重启 `donson-music.service`，核对匿名音源进程号与健康响应。访客解析器可能被其他应用复用，不能随网页一起停止。退回旧单元时，应先检查旧版的 `PartOf` 并采用不传播依赖的单服务操作。

桥接程序有变更时应在空闲窗口单独重启站主容器与成员管理器。每次新建成员容器时，从当前发布目录一次性解析两个只读挂载路径。清理旧版本前先核对运行中容器和网页服务的实际挂载及运行目录。保留可回退的上一版本、匹配的服务单元和受限数据备份。回退程序时避免覆盖用户的新数据。

## 页面与封面交付

匿名首页可以在不可共享缓存的 HTML 中携带当次公开精选。若浏览器带有登录态、从其他站点进入或公开列表过大，先请求本站曲库接口，私人数据始终不进入 HTML。支持的新版登录客户端会随登录成功响应取得自己的曲库，旧版仍能按原方式读取。不得对网页或 API 设置全站缓存规则。

仅公开资源白名单中的插画、图标、`app.css`、`app.js`、`lens.js` 和 `optics.js` 使用 `/v/<内容摘要>/…`。脚本和样式以解压后的 SHA-256 命名并带 SRI，图片沿用前 20 位十六进制摘要。只有匹配完整路径并成功返回的 GET 和 HEAD 才声明 7 天共享缓存。旧路径、错误和带额外查询参数的请求都不共享缓存。反向代理应保留路径和编码协商，勿重写脚本、样式字节或启用自动注入。

首屏 CSS 和模块脚本在页面头部并行加载。光学脚本独立按需加载。登录预取只允许固定的同源接口，页面 CSP 仅为这段预取代码声明内联脚本摘要。访客的公开引导和预载按压缩后的实际字节数控制。超过 3 KiB 时先去掉卡片预载，仍超限则改由曲库接口读取完整列表。

若上一版已采用外置脚本，先核实旧发布包来源并验证其清单，再用 `python deploy/pack.py --minify --previous-release /path/to/extracted-release` 保留上一版静态资源。构建时只从清单核验过的 `src/client.min.json` 和该版附带的 `public/optics.js` 读取对应内容。发布时仍要核对新旧 URL 可访问，尤其要在切换前打开网页、切换后首次使用光学控件。对提前回滚的场景也应预先准备保留新版资源的回滚包。旧网页直接内联客户端时无需此选项。

使用 PowerShell 7 和支持 libwebp、libaom-av1 的 FFmpeg 执行 `./scripts/encode-delivery.ps1` 可从原画重建公开交付尺寸。访客首页在应用脚本到达前通过 `picture` 选择卡片和首张横幅。卡片有 128、168 和 336 像素三种 AVIF，不支持 AVIF 或资源损坏时使用 WebP。沉浸播放器和高清屏保留大图。上游封面仅在当前浏览器页面短期复用，私有请求禁止共享缓存。

滑杆光影由 `lens.js` 绘制。指针接触玻璃控件后，页面才请求带 SRI 的同源 `optics.js`。原生操作不等渲染器。光学层在工作线程预热用到的着色器，最多保留 12 个装饰节点。原生滑杆的局部光影独立限为 6 个对象。支持的浏览器会在本机短暂绘制背景和登录过渡，跳过授权表单、二维码、歌词、账号表和故障表，不保存、上传截图或请求第三方脚本。无硬件支持、驱动准备失败、启用减少动态效果或强制色彩时保留基础控件。

仓库已包含生成的光学脚本，无需在服务器上安装 React。更新前请查看 [上游来源和校验值](../vendor/liquid-glass/source.json)。在独立的 React 19 与 Tailwind 4 项目中按[官方安装说明](https://liquidglass.onemorethink.dev/docs/installation)运行 `npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json`。核对需要的文件与固定提交，保留上游源文件和许可。界面适配集中在 `deploy/optics.jsx` 和 `deploy/music-popup.jsx`。

开发机安装仓库声明的依赖后运行 `node deploy/build-glass.mjs`，随后加 `--check` 验证产物。UI SDK 和 Tailwind 只参与开发机构建。工具类限制在异步按钮、滑动确认和 `deploy/music-widgets.jsx` 的局部容器，整页最多增强 8 个设置和筛选控件。背景采样通过 `data-glass-skip` 排除敏感区域与内联 SVG，保持现有页面安全策略。

构建时校验上游原文件的哈希，仅在网页产物里调整编译调度及绘制和降级通知，保留组件原文件与光学公式。跳过两组通用预编译。首次打开关联菜单时，内容和焦点立即可用，等待约 480 毫秒再按需编译面板效果，避免短暂打开就占用共享显卡队列。编译期间保留可读的实色底，画布首次绘制后才撤掉。

主线程用 `KHR_parallel_shader_compile` 查询完成信号，收到后再查链接结果。背景混合尚未就绪时直接显示新画面。菜单关闭后停止轮询它的程序，其他后台预热最长约 15 秒。驱动缺少扩展、链接失败且无可用替代，或可见控件累计重试约 15 秒仍未就绪时，保留基础控件。用 `CASES=cold` 运行 `test/signed-surface-browser.mjs` 可在支持真实光学层的 Chromium 验证快速关闭、等待中选择、关闭后停止轮询和绘制后按 Esc 返回焦点。

## 测试

```sh
node --test test/*.test.mjs
python3 -B test/bridges.py
node --expose-gc test/catalog-memory.mjs
node --expose-gc test/upstream-abort.mjs
node test/slow-playlists.mjs
npm install
npx playwright install chromium firefox webkit
node test/packed-client.mjs
# 所有浏览器回归默认静音，覆盖独立页面及后台换源播放器
node test/browser.mjs
node test/settings-browser.mjs
node test/signed-surface-browser.mjs
node test/review-browser.mjs
node test/discover-browser.mjs
node test/members-browser.mjs
node test/delivery-browser.mjs
node test/audit-browser.mjs
node test/player-browser.mjs
node test/preload-browser.mjs
node test/account-player-browser.mjs
node test/appearance-browser.mjs
node test/cover-pressure-browser.mjs
node test/motion-browser.mjs
node test/recordings-browser.mjs
node test/recording-state-browser.mjs
node test/shell-browser.mjs
node test/quality-browser.mjs
node test/interaction-browser.mjs
node test/lens-browser.mjs
node test/journeys-browser.mjs
node test/glass-browser.mjs
node test/material-browser.mjs
node test/lyrics-browser.mjs
node test/admin-glass-browser.mjs
node deploy/build-glass.mjs --check
```

浏览器检查使用临时站点目录、测试账号和示例文件，登录、导入、实际文件比对和桌面管理的联调由 members-browser.mjs 通过独立模拟音源完成。可用 `ENGINE=webkit` 切换引擎，先安装对应浏览器。`LIVE=1` 会查询真实曲目，`TEST_QR=1` 会请求平台二维码，不会自动确认登录。网络和平台结果会发生变化。

`journeys-browser.mjs` 在隔离的模拟账号和访客页面检查歌单、批量选择、键盘焦点、队列和返回位置。默认宽度为 1440 与 390 像素，可用 `JOURNEY_WIDTHS=320,390,844,1440` 扩展，`MOVE=1` 开启动画，`LIGHT=1` 检查浅色主题。测试启动后先验证媒体输出静音，再开始交互。Chromium 还会发送触摸事件，检查取消拖动、快速下滑和紧接着的下一次点击。

`review-browser.mjs` 使用本地模拟音源，不需要外部账号。它会延迟首个音质响应，验证连续切档、暂停续播、授权回执、音质查询失败后的断开入口和偏好隔离。若只需复查这些路径，可以单独运行它。`catalog-memory.mjs` 使用大页面和少量记录的模拟数据，检查短字符串是否导致整页内容继续留在内存中。

生产排查时请保留原有绑定。授权回执中断时站点会复核服务器上的凭据，如检测到未确认的变更则尝试恢复原绑定。如果平台服务仍然离线，页面会提示无法确认，请在连接恢复后打开「音乐平台」检查。不要仅根据一次音质检查失败重新扫码。

播放器回归通过本地模拟音源测试拖动预览、单曲切档、实际格式、封面进度、歌词定位、队列和键盘。Chromium 另用触摸事件测试滑动切歌、轻触展开和滑杆提交。使用环境变量 WIDTHS 指定逗号分隔的宽度，例如 `1440,390,320,844`。测试截图仅写入本机 .cache。
