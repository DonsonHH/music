# 自托管

Node 进程默认只在本机监听。首次启动前可设置以下环境变量。凭证和私人曲库应由服务账号单独保管，放在静态目录和版本目录之外。

| 变量 | 用途 |
| --- | --- |
| `PORT` | 本机监听端口，默认 37820 |
| `MUSIC_USERNAME` | 站主用户名，默认 owner |
| `MUSIC_PASSWORD` | 随机高熵密码，至少 12 字节。未设置密码或摘要时，首次启动自动生成 |
| `MUSIC_PASSWORD_SHA256` | 可选的 64 位十六进制 SHA-256 摘要，优先于明文配置。仅用于随机高熵密钥 |
| `MUSIC_DATA_DIR` | 永久保存曲目数据、站主歌单和上传文件。默认项目下的 private |
| `MUSIC_DL_URL` | 独立音源服务在本机的 HTTP 地址，默认 http://127.0.0.1:37783/music |
| `MUSIC_DL_SESSION` | 可选的本机音源服务会话。它属于音源服务，不能作为音乐平台账号登录 |
| `MUSIC_ORIGIN` | 对外使用的 HTTPS 源，例如 https://music.example.com，不带结尾斜杠 |

可从 [go-music-dl 的发布页](https://github.com/guohuiyuan/go-music-dl/releases/tag/v1.1.10) 取得对应平台的 CLI，在一个独立工作目录内先创建 `data/downloads`，然后执行以下命令。请核实监听地址只包含回环地址。

```sh
music-dl web --desktop --no-browser --port 37783
```

桌面模式面向本机使用。网关只能转发给 Node 站点，不能直接转发到音源服务。站点通过受限接口访问音源，在线曲目采用实时取流，应用不调用下载保存接口。上游可能自行记录查询，请限制日志访问。共享给访客的实例应保持匿名，不要录入私人会员凭据。

## 反向代理

使用 HTTPS，保留 Host、Origin 和 Range，确保网关覆盖 X-Forwarded-Proto 以及用于限流的 CF-Connecting-IP。不要信任客户端自行提供的代理头。登录后使用仅限当前主机的 Secure、HttpOnly Cookie。HTML、曲库、音频、歌词和身份接口禁止共享缓存，访问日志应排除查询字符串。音频请求可能包含短期单曲播放凭证。

切换新版本前，备份整个数据目录及环境配置。确认没有老页面依赖失效资源，复测匿名列表、登录、拖动和退出。应用重启将结束现有会话。接入网络音源前请确认相关平台条款与公开播放权限。即使歌名、歌手相同，不同平台仍可能提供不同版本。

## 测试

```sh
node --test test/*.test.mjs
npm install
npx playwright install chromium
node test/browser.mjs
```

浏览器检查使用独立的临时目录、测试账号和示例文件。可用 `ENGINE=webkit` 切换引擎，先安装对应浏览器。只有显式设置 `LIVE=1` 才会在浏览器测试中查询真实在线音源。网络和平台结果会发生变化。
