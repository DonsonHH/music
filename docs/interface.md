# 浏览、听歌和管理

- 搜索结果和歌单工具栏依次提供播放、筛选、下载和多选。下载按权限显示。Tab 进入工具栏，左右键切换，Home 和 End 跳到两端。手机可长按图标查看提示。从读取整张歌单到首曲起播前，可再点一次播放位置的按钮取消加载。
- 下载先进入选曲。全选只勾选页面已显示的曲目，加载更多不会自动勾选新行。多选也可播放、导入歌单、加入队列或喜欢。点操作后核对曲数，再按确认。Esc 先收起确认框，再退出多选。
- 切换分段选项时可以直接点目标，也可以从任一选项拖动到目标后松开。方向键选择，Home 和 End 到两端。拖动中不会发起新的搜索请求。
- 进入平台歌单后，放大镜会在已加载的歌曲里查找歌名、歌手或专辑。查找状态下，整组操作只作用于匹配结果。需要更多歌曲时点「加载更多」。退出查找后恢复原列表。
- 列表中的锁表示私人曲目。平台图标旁的加号与数字表示合并的其他音源数量。平台选择器、授权、报错与确认对话框保留完整名称。
- 平台图标默认使用随主题变化的单色线稿。打开「设置 → 外观与歌词 → 彩色平台图标」，可在开关左侧预览彩色样式。偏好按访客和账号分开保存在当前浏览器。系统强制色彩优先使用线稿。
- 音乐平台状态刷新时会保留键盘焦点。若在别处更换了平台授权，旧窗口的断开确认会失效。服务端在清除授权前会再次核对当前版本。旧版页面收到连接已变化的提示时，请刷新后重新确认。
- 沉浸播放器按行时间轴跟随。相邻行依次进入中心，可随时滚动查看其他段落。停止滚动约三秒会恢复跟随，也可点定位按钮立即返回。上下方向键只浏览歌词，回车才定位到那一行。标明职务的制作信息用小字展示，底栏在这段时间显示歌手。无同步时间轴的文本保留静态显示。
- 在设置中把动态光影调为零，关闭光影和背景模糊。系统的减少动态效果偏好关闭移动与弹性动画。光学层不可用时，基础控件仍然可用。管理中心跟随系统主题，在窄屏下按账号和事件分别分组。

## 沉浸播放器

底栏爱心随曲名、歌手或当前歌词的可见宽度移动。暂停和恢复时，支持网页音量控制的设备会在约 0.34 秒内渐弱或渐强。中途再按可反向，滑杆保留设定音量。

点封面从底栏展开播放器，点左上角或下拉顶部收回底栏。右上角的图标会随浏览器的全屏状态变化。开合不改变播放进度。超出宽度的歌名和歌手名会往返滚动。系统开启减少动态效果后直接切换，长标题可手动横向浏览。

- 点底栏音质，打开[音质与倍速](quality.md)面板。登录后可在这里切换音源和歌词源。歌词源按钮上的图标表示当前歌词平台。
- 点歌名旁的省略号，操作菜单在按钮旁展开。选「添加到歌单」后再选择歌单。返回上一步会回到省略号菜单。用户权限和歌曲状态决定菜单中有哪些操作。
- 短按循环按钮可依次切换顺序播放、列表循环、单曲循环。长按或按上下方向键可打开单选菜单。随机播放保留原来的开关状态。
- 菜单里用上下方向键移动，Home、End 跳到首尾，回车或空格选择。按 Esc 关闭并回到触发按钮。

## 设计参考

[Liquid Glass UI 的布局规则](https://liquidglass.onemorethink.dev/docs/layout)用于网页版和[管理中心](management-ui.md)。含搜索框的工具行高 48 像素，常规控件和紧凑操作分别使用 40 与 32 像素。相邻的独立按钮留出 8 像素。同一组里的按钮共用外框、焦点顺序和按压反馈。长列表和大段文字保持平面，避免滚动时堆叠模糊。

网页保留原生按钮、滑杆和可编辑字段。指针悬停或按下时，控件会轻微膨起，拉远后回弹。开关和分段选项能拖动预览，弹层沿触发点展开和收起。登录或注册成功时，支持的设备可以使用[整页过渡](https://liquidglass.onemorethink.dev/docs/sweep)。日常切页、切歌、键盘和减少动态效果模式下优先及时响应。

[固定版本的组件](https://github.com/bilalgursen/liquid-glass/tree/2107a389cc0afecacc98e94c3ebb935123eea4d9)按用途启用。歌曲行、编辑框、播放器和键盘导航仍由网站管理。光学层尚未就绪或不可用时，原生控件仍可工作。打包与校验见[自托管指南](hosting.md)。

| 使用场景 | 交互 |
| --- | --- |
| 曲目操作 | [GlassButtonGroup](https://liquidglass.onemorethink.dev/docs/button-group) 共享外框。按钮用 GlassReveal 展开操作名称，确认框使用 [Popover](https://liquidglass.onemorethink.dev/docs/popover) 的 GlassPopup 形变。多选时操作组吸顶。 |
| 歌单内查找 | [GlassSearch](https://liquidglass.onemorethink.dev/docs/search) 展示匹配数量，下方曲目列表直接显示搜索结果。 |
| 播放队列 | 从底栏队列按钮上方展开。按 / 搜索，按 Home 或 End 移到首尾，Esc 先退出查找，再收起队列。长队列一次最多挂载 96 行。 |
| 搜索类型、设置分栏 | 用 [GlassLens](https://liquidglass.onemorethink.dev/docs/tabs) 显示选中位置。搜索框中预选类型不会自动提交关键词。 |
| 设置里的单选列表、音质详情、同曲音源 | 使用 [GlassPopup](https://liquidglass.onemorethink.dev/docs/select) 的三种展开方式。列表从选择框拉开，音质面板沿按钮上缘展开，使用 [Popover](https://liquidglass.onemorethink.dev/docs/popover) 的 morph 动效。账号菜单、歌曲操作、循环模式、播放队列和音源选择使用 [Menu](https://liquidglass.onemorethink.dev/docs/menu) 的 grow 动效。 |
| 外观和歌词调节 | 三个 [RangeSlider](https://liquidglass.onemorethink.dev/docs/slider) 共用一种样式。音质需要先预览再确认，保留独立的离散档位和原生滑杆。 |
| 设置开关和筛选 | 设置使用 [Switch](https://liquidglass.onemorethink.dev/docs/switch)，筛选使用 [GlassDropdownMenu](https://liquidglass.onemorethink.dev/docs/dropdown-menu) 和可勾选菜单项。每首歌曲保留原生复选框。 |
| 检查授权与音质 | [GlassActionButton](https://liquidglass.onemorethink.dev/docs/action-button) 在检查期间保留焦点并阻止重复提交。切换页面后再回来会继续等待同一次检查，切换平台授权会放弃旧结果。各平台结果以对应行显示为准。 |
| 删除本地音频副本 | 启用 [Slide to Confirm](https://liquidglass.onemorethink.dev/docs/slide-to-confirm) 时，拖动到末端或在滑杆上长按回车确认。部分滑动不会提交。普通歌单编辑沿用对话框。 |
| 歌词和播放键 | 手动浏览歌词时，第一次 Esc 回到当前行，第二次才收起播放器。若有浮层，先关闭浮层。 |

[沉浸歌词](lyrics.md)参考 [YAQMC 的歌词视图](https://github.com/YAQMC/YAQMC/blob/91cbe3e0fa2b8cd2b6024f1f5a5d4f357c5ef7e1/src/components/lyrics-scene/LyricsViewport.tsx)对层次、定位和减少动态效果的处理。按已有行时间戳同步，不推测逐字时间。

## 平台标识

标识仅用于辨别音乐来源。QQ 音乐的图形轮廓参考 [Musicfetch 的 QQ Music 图标](https://musicfetch.io/services/qq-music/assets)。网易云音乐、Spotify、Apple Music、哔哩哔哩的图形路径取自 [Simple Icons 图标集](https://github.com/simple-icons/simple-icons/tree/8bfa5320cbdd23ae5160ec5bb74e8464d1f48480/icons)，参见[许可](https://github.com/simple-icons/simple-icons/blob/8bfa5320cbdd23ae5160ec5bb74e8464d1f48480/LICENSE.md)和[商标声明](https://github.com/simple-icons/simple-icons/blob/8bfa5320cbdd23ae5160ec5bb74e8464d1f48480/DISCLAIMER.md)。其余来源使用本站自绘简记。图标随客户端本地提供，无需向这些平台发送图标请求。
