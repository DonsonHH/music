# 浏览、听歌和管理

- 搜索结果和歌单工具栏依次提供播放、导入、下载和多选。下载会根据权限显示。按 Tab 进入工具栏后，左右键移动，Home 和 End 跳到两端。光标悬停或键盘聚焦会显示操作名称。手机长按只显示提示，不执行操作。
- 切换分段选项时可以直接点目标，也可以从已选项拖动到其他项再松开。拖动中不会发起新的搜索请求。
- 进入平台歌单后，放大镜会在已加载的歌曲里查找歌名、歌手或专辑。查找状态下，整组操作只作用于匹配结果。需要更多歌曲时点「加载更多」。退出查找后恢复原列表。
- 列表中的锁表示私人曲目。平台图标旁的加号与数字表示合并的其他音源数量。平台选择器、授权、报错与确认对话框保留完整名称。
- 平台图标默认使用随主题变化的单色线稿。打开「设置 → 外观与歌词 → 彩色平台图标」，可在开关左侧预览彩色样式。偏好按访客和账号分开保存在当前浏览器。系统强制色彩优先使用线稿。
- 音乐平台状态刷新时会保留键盘焦点。若在别处更换了平台授权，旧窗口的断开确认会失效。服务端在清除授权前会再次核对当前版本。旧版页面收到连接已变化的提示时，请刷新后重新确认。
- 沉浸播放器按行时间轴跟随。相邻行依次进入中心，可随时滚动查看其他段落。停止滚动约三秒会恢复跟随，也可点定位按钮立即返回。上下方向键只浏览歌词，回车才定位到那一行。标明职务的制作信息用小字展示，底栏在这段时间显示歌手。无同步时间轴的文本保留静态显示。
- 在设置中把动态光影调为零，关闭光影和背景模糊。系统的减少动态效果偏好关闭移动与弹性动画。光学层不可用时，基础控件仍然可用。管理中心跟随系统主题，在窄屏下按账号和事件分别分组。

## 设计参考

参考 [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass/tree/38ed8b9b2792e80cc6878230f395318a9c1d4d61) 的组件交互，以及 [YAQMC 的歌词视图](https://github.com/YAQMC/YAQMC/blob/91cbe3e0fa2b8cd2b6024f1f5a5d4f357c5ef7e1/src/components/lyrics-scene/LyricsViewport.tsx) 对定位、层次和减少动态效果的处理。本站使用现有原生控件、CSS、Web Animations 和按需启动的 WebGL 层。没有加入 React 或第三方运行时。歌词按已有行时间戳同步，不推测逐字时间。

## 平台标识

标识仅用于辨别音乐来源。QQ 音乐的图形轮廓参考 [Musicfetch 的 QQ Music 图标](https://musicfetch.io/services/qq-music/assets)。网易云音乐、Spotify、Apple Music、哔哩哔哩的图形路径取自 [Simple Icons 图标集](https://github.com/simple-icons/simple-icons/tree/8bfa5320cbdd23ae5160ec5bb74e8464d1f48480/icons)，参见[许可](https://github.com/simple-icons/simple-icons/blob/8bfa5320cbdd23ae5160ec5bb74e8464d1f48480/LICENSE.md)和[商标声明](https://github.com/simple-icons/simple-icons/blob/8bfa5320cbdd23ae5160ec5bb74e8464d1f48480/DISCLAIMER.md)。其余来源使用本站自绘简记。图标随客户端本地提供，无需向这些平台发送图标请求。
