# Donson Music · 私人音乐室与精选歌单

[打开音乐站](https://music.donson.top/) · [自托管指南](docs/hosting.md) · [六首原创器乐的制作](docs/recording.md)

一台可以分享歌单的私人网页播放器。访客打开网页就能听公开精选，站主登录后可以跨平台找歌、补录文件、管理私人曲库。听到喜欢的段落，点底部封面展开歌词，再点那一行就能跳回去。

![Donson Music 深色主题下的曲库、原创封面和常驻播放器](docs/home.webp)

## 先听一首

仓库内置六首原创器乐，共 7 分 13 秒。它们可以在没有外部音源的情况下播放，每一首都有与小节同步的随笔。

| 曲目 | 时长 | 从这里开始听 |
| --- | ---: | --- |
| [海岸公路](starter/audio/coast.mp3) | 1:15 | 等电吉他把旋律交给弦乐 |
| [晨光](starter/audio/morning.mp3) | 1:11 | 听三拍钢琴与很轻的鸟鸣 |
| [晚风](starter/audio/evening.mp3) | 1:21 | 尼龙弦吉他之后，萨克斯吹出第二段 |
| [橘子汽水](starter/audio/radio.mp3) | 1:02 | 跟着贝司和切分吉他打拍子 |
| [山野来信](starter/audio/summit.mp3) | 0:58 | 长笛、弦乐与圆号逐层加入 |
| [深蓝回声](starter/audio/tide.mp3) | 1:26 | 戴上耳机，听左右声道的回声 |

线上精选由站主单独维护。仓库不包含站主账号、私人曲库、第三方歌曲文件、平台登录会话或线上数据库。

## 本地启动

安装 Node.js 22.16 或更新版本，克隆项目后运行以下命令。播放内置音乐无需安装 npm 运行时依赖。

```sh
git clone https://github.com/DonsonHH/music.git
cd music
node server.mjs
```

打开 [http://127.0.0.1:37820](http://127.0.0.1:37820)。自托管默认用户名为 `owner`，第一次启动会生成随机密码，保存在数据目录的 `owner-key.txt`。通过 `MUSIC_USERNAME` 和 `MUSIC_PASSWORD` 可自行配置。公开演示站使用独立的站主账号。

要从网络搜索音乐，请先在本机独立运行 [go-music-dl](https://github.com/guohuiyuan/go-music-dl)。Windows x64 也可以在 PowerShell 7 中直接运行 `./start-local.ps1`，脚本会下载并校验固定版本的音源程序，然后启动站点。其他平台见[配置说明](docs/hosting.md)。

## 听歌与整理

- **浏览与播放**　常驻底栏、播放队列、随机与循环、亮暗主题、浏览器支持时的系统媒体控制。按 `/` 搜索，左右方向键切歌，Esc 收起歌词。
- **沉浸歌词**　从封面取色，播放中缓慢流动。支持逐行高亮、点击跳转、手动浏览后回到当前行，并尊重系统的减少动态效果设置。
- **私人曲库**　登录后可以在线搜索、即时播放、加入歌单。原来源不可播放时，尝试其他平台上同名、同歌手且时长相近的版本。在线音频不写入站点曲库。
- **本地补录**　支持 MP3、M4A、AAC、FLAC、OGG、WAV 和可选的 UTF-8 LRC。浏览器解码支持各有差异。新曲目默认私有，在更多菜单里可以单独公开。
- **访客收藏**　喜欢、歌单和最近播放保存在当前浏览器。站主的歌单和收藏存放在服务端。

![播放器中的原创器乐随笔与同步高亮](docs/stage.webp)

## 开发与致谢

后端使用 Node.js 内置 HTTP 和流接口，前端采用原生 JavaScript 与 CSS。运行 `node --test test/*.test.mjs` 可验证登录、权限、音频分段请求、持久化和换源。浏览器测试见[自托管指南](docs/hosting.md#测试)。

设计参考了 [Solara](https://github.com/akudamatata/Solara) 的沉浸式播放体验。在线检索与取流由独立的 [go-music-dl](https://github.com/guohuiyuan/go-music-dl) 实例提供。器乐由原创曲谱、[FluidSynth](https://www.fluidsynth.org/) 和 [GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS) 渲染，插画使用图像生成工具创作。

项目代码沿用 [MIT 许可证](LICENSE)。第三方服务、软件、音色库及在线内容适用其各自条款。请只公开你有权分享的作品。
