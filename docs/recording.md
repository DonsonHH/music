# 六首原创器乐的制作

这六首曲子都在 [sessions.py](../scripts/sessions.py) 里。每首都有独立的旋律、和声、配器和段落。音符用八分音符记谱，短横线延音，点号停顿。脚本将每段谱子编成 MIDI，再交给软音源演奏。网站直接播放已经混好的 MP3。

| 曲名 | 拍号 · 速度 | 编排 |
| --- | --- | --- |
| 海岸公路 | 4/4 · 106 | 电吉他与电钢琴对答，副段加入弦乐与切分节奏 |
| 晨光 | 3/4 · 84 | 钢琴分解和弦，竖琴过门，鸟鸣使用调频合成 |
| 晚风 | 4/4 · 86 | 尼龙弦吉他与低音提琴，萨克斯在中段接过旋律 |
| 橘子汽水 | 4/4 · 112 | 电贝司、短促键盘、切分吉他与铜管点缀 |
| 山野来信 | 3/4 · 117 | 长笛、钢弦吉他、弦乐与圆号，后段加入低鼓 |
| 深蓝回声 | 4/4 · 69 | 颤音琴、氛围铺底、缓慢的合成泛音与立体声回声 |

## 重建

需要 Python 3.11、FFmpeg、[FluidSynth](https://github.com/FluidSynth/fluidsynth/releases/tag/v2.6.4) 和 [GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS/tree/684543d5e5efaef08d02be50dcda8d552478fa60) 音色库。MIDI 乐器取自 Chris Collins 的 GeneralUser GS v2.0.3，音色库本身不随仓库分发，使用前请查阅[作者说明](https://github.com/mrbumpy409/GeneralUser-GS/blob/684543d5e5efaef08d02be50dcda8d552478fa60/documentation/LICENSE.txt)。

```sh
python -m pip install numpy scipy soundfile mido==1.3.3
export SOUNDFONT=/path/to/GeneralUser-GS.sf2
export FLUIDSYNTH=/path/to/fluidsynth
python scripts/sessions.py morning
```

省略曲目标识会重新制作全部六首，并覆盖 `starter/audio` 下的同名 MP3。中间 MIDI、浮点 WAV 和混音保存在 `.cache/audio`。渲染过程中叠加自行合成的环境声，按节拍做声道延迟，接着进行均衡、压缩和双遍响度调整。最终文件均为 44.1 kHz 立体声，目标响度为 −15 LUFS。每首的器乐随笔根据小节定位，时间轴见 [selections.mjs](../src/selections.mjs)。
