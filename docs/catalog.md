# 在线曲库适配

本文记录站点与 go-music-dl Web 服务的接口边界。依据为 [v1.1.10 路由](https://github.com/guohuiyuan/go-music-dl/blob/v1.1.10/internal/web/music.go)、[v1.1.10 音源工厂](https://github.com/guohuiyuan/go-music-dl/blob/v1.1.10/core/service.go) 和 [v1.1.11 音源注册表](https://github.com/guohuiyuan/go-music-dl/blob/v1.1.11/core/sources.go)。升级时应重新检查 HTML 模板、音质枚举、试听语义和分页上限。

## 支持范围

| 操作 | 来源 |
| --- | --- |
| 单曲、歌单 | 网易云、QQ、酷狗、酷我、咪咕、汽水、Apple Music、Spotify、Bilibili、Jamendo、JOOX、千千、5sing |
| 专辑 | 上述来源中除 Bilibili 和 5sing 外的 11 个 |
| 分类 | 网易云、QQ、酷狗、酷我、咪咕、千千、JOOX、汽水、Apple Music、Spotify |
| 榜单 | 网易云、QQ、酷狗、酷我、汽水、咪咕、Apple Music、Spotify |
| 每日推荐 | 网易云、QQ、酷狗、酷我、Spotify |
| 我的歌单 | 网易云、QQ、酷狗、汽水、Spotify、Bilibili |

列表表示上游实现了对应入口。网络、地区、第三方登录状态、版权和平台服务状态都会影响实际返回。Apple Music 和 Spotify 仅提供官方试听。若关闭试听过滤，可单独选择平台查看试听曲目。Spotify 的个人歌单需要用户授权，仅配置开发者凭据时仍按未绑定处理。任何搜索失败都应保留明确提示，不显示上游原始错误或内部地址。

## 站内接口

服务端为每个登录账号单独创建 `createCatalog({getClient,remember,info})`。三个回调都必须限定在同一账号。更换平台绑定、注销或回收账号运行环境时调用 `reset()`，同时清空该账号的在线曲目暂存和解析器缓存。未登录请求不得进入此模块。

`GET /api/explore` 通过 `op` 区分用途。

| op | 其他参数 | 用途 |
| --- | --- | --- |
| search | q、type、source、priority | 单曲、歌单、专辑搜索。type 分别为 song、playlist、album |
| link | q | 提取受支持的公开分享链接，直接打开曲目或 B 站可见收藏夹 |
| charts、categories、recommend、mine | source | 平台榜单、歌单分类、推荐、个人歌单。省略或 all 表示聚合 |
| category、chart、detail | id | 打开分类、榜单、歌单或专辑。B 站收藏夹用 detail |

`page` 从 1 开始。`more` 为真时保留原查询并增加页码。分类详情每页 60 项，歌单、榜单和链接详情每页 200 项。搜索与推荐聚合后在站内分页，通常每页 60 项，分类入口每页 200 项。上游的个人歌单路由对各平台调用第一批最多 50 项，不能据此保证列出了账号的所有歌单。B 站收藏夹按上游返回的第一分 P 的 BV 号及 CID 播放。

`clean=1` 表示过滤现场、混音、Demo 等版本。`short=1` 表示过滤明确试听及已知时长不足 60 秒的条目。默认均开启，独立传 0 关闭。聚合单曲搜索开启试听过滤时会跳过只返回试听的平台。手动指定 Apple Music 或 Spotify 时仍会向该平台请求并提示是否过滤了试听。非零时长刚好为 60 秒会保留，单独的明确试听标记仍然有效。

响应包括 `title`、`items`、`tracks`、`sources`、`warnings`、`filtered` 和 `more`。个人歌单额外提供 `connected`，表示当前是否有适用授权。上游的 `/cookies` 仅由对应账号的适配器读取以选择已绑定平台。不得记录其原始内容。服务端仅保存短期资源映射，外部链接、解析地址和上游认证材料均不随响应返回。`GET /api/explore-cover/:id` 仅取本账号的不透明条目 ID，按普通封面转发逻辑再次检查图片类型。

## 播放与下载

`MusicDL.details(t)` 中 `requestedQuality` 是用户选择，`selectedQuality` 是交给平台的兼容档位。上游还可能自行降档。实际响应的 `format`、`bytes` 和存在时的 `observedDuration` 用于展示实测信息。仅凭请求档位不能宣称实际达到无损或 Hi-Res。适配器可识别上游试听标记、明确的时长响应头和首个媒体块内可读的 MP4、FLAC 或带 Xing 的 MP3 时长。部分流不提供这些信息，浏览器还应依据播放时取得的媒体时长补充判断。

下载前由站点校验登录账号、管理员策略、个人平台绑定及下载权限。`canDownload(t,signal)` 仅检查媒体是否适合下载，汽水还要求上游明确判定非试听。`download(t,signal)` 不换源，不使用在线播放流，不调用保存到服务器或入队接口。仅接受原平台 HTTP 200 附件，拒绝明确试听、空响应、分段响应和非媒体类型。站点专用上游必须禁用 WebDAV，同一实例若另有 WebDAV 配置，go-music-dl 可能主动将下载内容发送过去。下载文件名和响应头由站点单独生成，禁止转发上游 Cookie 或签名地址。

## 开销与验证

每账号最多保留 12 份已解析的结果，合计不超过 1800 个条目。普通结果缓存 90 秒，个人歌单缓存 30 秒。最多保存 2400 个短期资源标识，30 分钟后过期。缓存不保存音频、原始 HTML 或上游响应头。聚合搜索分组并发，单组等待最多 4.2 秒，其他聚合页面为 6.5 秒，单一平台和详情为 15 秒。站点入口限制每人 6 个并发查询、全站 12 个。每账号每分钟 120 个查询额度，聚合搜索计 3 个，其余各计 1 个。

运行 `node --test test/catalog.test.mjs` 可离线验证模拟响应、权限边界、下载附件、试听和错误处理。真实网络验证应使用独立、未登录、只监听回环地址的上游实例，仅请求公开元数据。登录账号内容、会员权益、下载成功及生产可用性均需另行验证。
