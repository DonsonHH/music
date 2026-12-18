const list=[
  ['coast','海岸公路','Coastline',75,106,4,'车窗摇下一半|海风先坐了进来|白线从车底穿过去|收音机调到第七台|沿着蓝色的弯道|把城市留在身后|隧道里短短的几秒|我们跟着鼓点唱错了拍|山那边又亮了起来|橙色的太阳贴着海|下一站不看路牌|就听海浪报时',[0,2,4,7,10,12,15,18,20,23,26,29]],
  ['morning','晨光','First Light',71,84,3,'第一班列车经过|草叶上的露珠|闪了一下|天就亮了|窗台有半杯凉茶|杯底沉着一小片云|我把窗户推开|鸟鸣落进空房间|等水烧开的工夫|对面楼顶的白鸽|已经绕着这座城|飞完了第一圈',[0,2,4,6,8,11,14,16,19,22,26,29]],
  ['evening','晚风','Evening Breeze',81,86,4,'街灯一盏一盏醒来|月亮搭上末班车|卖花的人收起遮阳伞|只剩下两枝白玫瑰|我走过桥中央|听见有人在弹吉他|那个和弦悬了好久|船笛替他接了下去|霓虹在水里松开|一圈一圈地散去|隔着一条河|晚风把歌送回来',[0,2,4,7,9,11,13,15,18,21,24,26]],
  ['radio','橘子汽水','Orange Soda',62,112,4,'冰块碰了一下杯沿|磁带转过了 A 面|午后是一枚橘子|剥开来慢慢听|楼下有人骑车路过|铃声刚好落在反拍|你按下倒带键|想再听一遍|窗帘抬起又落下|橘子皮卷成小小的圈|歌已经播完|夏天还剩半瓶汽水',[0,2,4,7,9,12,14,16,19,21,24,26]],
  ['summit','山野来信','Alpine Letter',58,117,3,'风在山坡上写信|落款是一片草叶|我把脚步放轻|听远处的雪融化|溪水绕过一块青石|在鞋尖停了片刻|再往前走一小段|就能看见整座山谷|信封里没有日期|只夹着一小片春天',[0,3,6,10,14,18,22,25,29,33]],
  ['tide','深蓝回声','Blue Echo',86,69,4,'夜色慢慢沉入水底|一束微光游过|海面收起了星星|留下呼吸的声音|远处有一盏渔火|和岸上的灯交换暗号|我往深处喊了一声|下一个浪头|就把那句话打散了|我在深蓝里等你|等一声很远的回音',[0,2,4,6,8,10,12,14,16,19,22]]
];
function stamp(seconds){
  const cs=Math.round(seconds*100);
  return '['+String(Math.floor(cs/6000)).padStart(2,'0')+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')+']';
}
export const selections=list.map(([id,title,album,duration,bpm,meter,lines,bars])=>{
  const words=lines.split('|');
  if(words.length!==bars.length)throw Error('Missing cue in '+id);
  return {id,title,artist:'Donson Studio',album,duration,source:'studio',file:id+'.mp3',public:true,
    lrc:words.map((line,i)=>stamp(bars[i]*meter*60/bpm)+line).join('\n')};
});
