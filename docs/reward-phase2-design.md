# 三连福利 · 第二期专属奖励设计方案（美术重构 / 星夜重画）

- 绑定视频：`BV1th2wzXEgi`「什么叫我把我做的UNO整个重画了一遍」
- 主题：美术重构 / 连骨头都换了；视觉方向：抽象派画作、梵高《星月夜》式唯美夜空
- 范围：仅设计与调研，本文不修改 `index.html` 或任何游戏源码
- 建议统一资源键名：`starry`（`SKINS.starry` / `FRAMES.starry` / `TITLES.starry`），CSS 后缀 `.skin-starry` / `.fr-starry` / `.fx-starry`，与一期 `sanlian` 同构，且经检索 `index.html` 内无 `starry` 键冲突

---

## 1. 三件命名

| 类别 | 中文名 | 资源键 | 设计由头（一句话） |
|---|---|---|---|
| 卡套 | **星夜重画** | `starry` | 这副牌从底纹、oval 到牌背整个重画了一遍，翻开来是一小片会旋转的星月夜。 |
| 头像框 | **星夜画框** | `starry` | 头像框就是画框，把头像直接挂进星月夜的金色展框里，呼应「重画」的画廊感。 |
| 称号 | **星夜画友** | `starry` | 跟一期「三连之友」同一句式，把「陪作者把牌一张张重画」的身份落在朋友称谓上。 |

命名共用一个词根「星夜」，与一期共用词根「三连」形成系列对称；三字结构分别是「主题＋动作 / 物件 / 身份」，口语、不中二、不书面，避免直接叫「星月夜」而与《元梦之星》《一梦江湖》的既有同名皮肤撞车。

---

## 2. 配色板（从《星月夜》提炼）

| 角色 | HEX | 对应画中元素 / 依据 | 用法与面积 |
|---|---|---|---|
| 主色·夜空群青 | `#1B3A7A` | 深蓝夜空的人工群青（ColourLex 颜料分析）／ PIGMENTORIA "Starry Night blue" `#1A3A7A` | 牌背、oval、头像框主环、舞台外圈 |
| 主色·极深夜蓝 | `#12233F` | everyhexcode 取样 `#2e4473` 压暗；#13161c 夜色黑提蓝 | 卡面叠层底色、oval 收口 |
| 描边·普鲁士蓝 | `#0B1730` | 梵高沿物体轮廓的深蓝抖动轮廓线 | 所有金色边外侧的 1–3px 暗色轮廓、数字投影 |
| 辅色·钴蓝漩涡 | `#2F55B8` | 月亮与亮漩涡的钴蓝（ColourLex）；取样 `#344B91` / `#28378D` | 笔触亮带、粒子、光晕 |
| 辅色·风蓝 | `#4B6C96` | everyhexcode "Wind Blue" `#4b6c96` | 笔触过渡层、星晕外圈 |
| 辅色·月光灰绿 | `#849B9E` / `#9EAF9B` | everyhexcode "Moonlit Gray" / "Glow Sage"，画中月周翠绿笔触 | 极少量星晕过渡，兼作翡翠绿桥接 |
| 衔接色·丝柏墨绿 | `#1F4A3E` | 画中丝柏绿 `#2A4A2A` 向牌馆翡翠绿 `#12613f` 靠拢 | 舞台内圈、暗角，不进牌面数字区 |
| 高光·铬黄星芒 | `#F9C94A` | 铬黄 / 镉黄星体（PIGMENTORIA `#E8C020`、COLOURlovers `#F9B514`） | 星点、边框高光、称号主色；**面积 < 5%** |
| 高光·星晕奶黄 | `#FCE89B` | COLOURlovers `#FBF097` / `#E9E079` | 星芒内圈、oval 中心光斑 |
| 高光·刮刀白点 | `#FFF6D8` | 画中调色刀刮出的白点、钛白混黄 | 数字描边、角标、星芯、流光 |

### 为什么能和翡翠绿＋鎏金共存、又不撞一期粉白

- **色相分工**：一期是 340° 粉白（`#fb7299` / `#ffffff`），二期是 220°–230° 群青钴蓝 + 45° 铬黄，三期建议回到翡翠绿＋积木原色；三期色相完全错开，同屏陈列也不会混。二期不使用任何粉色与大面积纯白底。
- **鎏金同源**：主视觉的鎏金 `#E8C06A` 与星芒 `#F9C94A` 同属暖黄家族，用 `#E8C06A` 做外缘金线、`#F9C94A` 做内部星点，等于把牌馆既有金线「点亮成星光」，不改大厅绿金结构。
- **翡翠绿保留**：`.table` 的 `#1f8059 → #072e20` 绒面与大厅绿底完全不动；`#stage.fx-starry` 只在桌沿外加群青/鎏金双环、`inset` 加一层 `#1F4A3E` 墨绿暗角，让绿呢从夜空里透出来。
- **蓝黄互补是原画核心**：色轮最大间隔的蓝 vs 黄，靠「蓝大面积、黄极小面积但最亮」制造视觉重心，而不是靠堆高饱和糖果色；黄面积严格控在 5% 以内，保证牌桌整体仍是深色调、不刺眼。

---

## 3. 卡套视觉规格（`.skin-starry`）

设计原则：**四色牌面底色与 `.oval` / `.corner` / 万能牌四色轮盘的位置、尺寸、可识别性全部保留**，只重画边框、底纹、oval 夜空、牌背与发光——正对应「连骨头都换了，但一眼还是 UNO」。所有纹理用纯 CSS 渐变与内联 SVG，不新增图片资源。

### 3.1 卡面边框、笔触底纹、内框与底部签名

```css
/* ══ 二期限定：星夜重画 · 梵高《星月夜》群青＋铬黄卡套 ══
   牌面四色漆面保留；叠层为短促旋涡笔触，黄光面积 <5% */
.card.skin-starry:not(.back){border-radius:14px;border-color:#F9C94A;
  box-shadow:0 0 0 1px #FFF6D8,0 0 0 3px #1B3A7A,0 0 0 5px #E8C06A,
    0 0 18px rgba(249,201,74,.5),0 10px 24px rgba(0,0,0,.55)}

.card.skin-starry:not(.back) .face{background:
  /* 星晕光斑：极小面积高光 */
  radial-gradient(circle at 22% 18%,rgba(252,232,155,.55) 0 2px,rgba(249,201,74,.22) 3px 10px,transparent 14px),
  radial-gradient(circle at 78% 74%,rgba(252,232,155,.4) 0 1.5px,rgba(249,201,74,.16) 2.5px 8px,transparent 12px),
  /* 短促厚涂笔触：两套方向交错，模拟 impasto 的波纹推进 */
  repeating-linear-gradient(18deg,rgba(27,58,122,.26) 0 4px,rgba(75,108,150,.14) 4px 8px,transparent 8px 14px),
  repeating-linear-gradient(-24deg,rgba(11,23,48,.22) 0 3px,rgba(249,201,74,.09) 3px 5px,transparent 5px 12px),
  linear-gradient(160deg,rgba(27,58,122,.22),transparent 45%,rgba(11,23,48,.32))}

/* 金色画框内线 + 深蓝轮廓：让笔触「停在画框内」不溢出到牌桌 */
.card.skin-starry:not(.back) .face::after{content:"";position:absolute;inset:4px;border-radius:8px;pointer-events:none;
  border:2px solid rgba(249,201,74,.88);
  box-shadow:inset 0 0 0 1px #0B1730,inset 0 0 14px rgba(11,23,48,.55),0 0 8px rgba(249,201,74,.35)}

/* 底部旋涡签名带：两道金黄弧线＋三颗星点，对应「重画」的落款 */
.card.skin-starry:not(.back) .face::before{content:"";position:absolute;left:0;right:0;bottom:5px;height:14px;
  pointer-events:none;z-index:4;
  background:
    radial-gradient(circle at 50% 50%,#FFF6D8 0 1.4px,#F9C94A 1.7px 3px,rgba(249,201,74,.35) 3.4px 5.8px,transparent 6.2px) 50% center/12px 12px no-repeat,
    radial-gradient(circle at 50% 50%,#FCE89B 0 1px,#F9C94A 1.2px 2.4px,transparent 2.8px) calc(50% - 15px) center/8px 8px no-repeat,
    radial-gradient(circle at 50% 50%,#FCE89B 0 1px,#F9C94A 1.2px 2.4px,transparent 2.8px) calc(50% + 15px) center/8px 8px no-repeat,
    linear-gradient(90deg,transparent,rgba(249,201,74,.5) 22%,rgba(249,201,74,.5) 78%,transparent) 50% 70%/100% 1.5px no-repeat;
  filter:drop-shadow(0 1px 1px rgba(11,23,48,.7))}

.card.skin-starry:not(.back)::before{background:linear-gradient(118deg,rgba(255,246,216,.28) 0%,rgba(252,232,155,.07) 16%,transparent 30%,transparent 76%,rgba(11,23,48,.22) 100%)}
```

### 3.2 Oval 夜空、四色数字与角标

把白色椭圆重画为「同心圆星晕」：中心星芒浅黄、外圈钴蓝旋涡、最外一道铬黄压边，数字改用亮化的同色系保证在深蓝底上对比 > 4.5:1。

```css
.card.skin-starry:not(.back) .oval{width:72px;height:102px;
  background:
    radial-gradient(circle at 50% 42%,rgba(252,232,155,.95) 0 7%,rgba(249,201,74,.42) 12%,transparent 28%),
    radial-gradient(circle at 68% 24%,#FFF6D8 0 1.8px,transparent 2.6px),
    radial-gradient(circle at 30% 72%,#FCE89B 0 1.4px,transparent 2.2px),
    repeating-radial-gradient(circle at 50% 42%,rgba(75,108,150,.42) 0 3px,transparent 3px 9px),
    linear-gradient(160deg,#2F55B8 0%,#1B3A7A 38%,#12233F 74%,#0B1730 100%);
  box-shadow:inset 0 0 0 3px #F9C94A,inset 0 0 0 5px #0B1730,
    inset 0 0 18px rgba(47,85,184,.55),0 4px 10px rgba(0,0,0,.35),0 0 0 1.5px rgba(232,192,106,.9)}
.card.skin-starry:not(.back) .oval::before{border-color:rgba(252,232,155,.45)}
.card.skin-starry:not(.back) .oval span{font-size:48px;
  text-shadow:0 2px 0 #0B1730,0 0 10px rgba(249,201,74,.4)}
.card.skin-starry.red .oval span{color:#FF8A80}
.card.skin-starry.yellow .oval span{color:#FFE07A}
.card.skin-starry.blue .oval span{color:#8CC0FF}
.card.skin-starry.green .oval span{color:#6EE7B7}
.card.skin-starry:not(.back) .oval .sym{font-size:27px;text-shadow:0 2px 0 #0B1730}
.card.skin-starry:not(.back) .corner{z-index:5;color:#FFF6D8;
  text-shadow:0 1px 0 #0B1730,0 2px 4px rgba(0,0,0,.65)}
```

万能牌保留规则可读的四色轮盘，只把中心圆盘换成夜空星核；选色后的四色渐变沿用基类，仅加金环：

```css
.card.wild.skin-starry .oval{width:72px;height:102px;
  background:conic-gradient(from 45deg,#ff4260 0 25%,#ffc93c 0 50%,#3390ff 0 75%,#2ed47f 0);
  box-shadow:inset 0 0 0 3px #F9C94A,inset 0 0 0 5px #0B1730,0 4px 10px rgba(0,0,0,.3),0 0 0 2px #E8C06A}
.card.wild.skin-starry .oval::before{inset:14px;
  background:radial-gradient(circle at 50% 45%,rgba(249,201,74,.45),transparent 55%),#12233F;
  border:0;box-shadow:inset 0 0 0 2px #F9C94A,inset 0 0 14px rgba(11,23,48,.9)}
.card.wild.skin-starry .oval span{font-size:36px;color:#F9C94A;text-shadow:0 0 10px rgba(249,201,74,.55)}
.card.wild.skin-starry.chosen .oval span{color:#FFF6D8;text-shadow:0 2px 0 #0B1730}
.card.wild.skin-starry.chosen .oval{box-shadow:0 4px 14px rgba(0,0,0,.45),0 0 0 3px #F9C94A,0 0 22px rgba(249,201,74,.65)}
```

### 3.3 牌背（纯星月夜油画，不画小电视）

```css
.card.back.skin-starry{border-color:#E8C06A;border-radius:14px;
  background:linear-gradient(160deg,#2F55B8 0%,#1B3A7A 36%,#12233F 74%,#0B1730 100%);
  box-shadow:0 0 0 1px #FFF6D8,0 0 0 3px #1B3A7A,0 0 0 5px #E8C06A,
    0 0 18px rgba(249,201,74,.45),0 10px 24px rgba(0,0,0,.55)}
.card.back.skin-starry .face{background:
  /* 双螺旋笔触：一张内联 SVG 模拟星云涡流 */
  url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 150'%3E%3Cg fill='none' stroke='%23F9C94A' stroke-width='2.4' stroke-linecap='round' opacity='.65'%3E%3Cpath d='M50 75 C50 58 74 56 76 74 C78 94 44 102 32 84 C18 64 44 38 68 48'/%3E%3Cpath d='M18 26 C34 16 54 30 46 44'/%3E%3Cpath d='M84 120 C68 132 48 116 58 102'/%3E%3C/g%3E%3C/svg%3E") center/100% 100% no-repeat,
  radial-gradient(circle at 50% 46%,rgba(252,232,155,.6) 0 4px,rgba(249,201,74,.2) 6px 16px,transparent 22px),
  repeating-linear-gradient(22deg,rgba(75,108,150,.32) 0 4px,rgba(47,85,184,.22) 4px 8px,transparent 8px 13px),
  repeating-linear-gradient(-28deg,rgba(11,23,48,.3) 0 3px,transparent 3px 9px),
  linear-gradient(160deg,#2F55B8,#1B3A7A 40%,#0B1730)}
.card.back.skin-starry .face::before{inset:6px;border:2px solid #E8C06A;border-radius:7px;
  box-shadow:inset 0 0 0 1px #0B1730,inset 0 0 18px rgba(11,23,48,.6)}
.card.back.skin-starry .face::after{color:#F9C94A;
  text-shadow:0 2px 4px rgba(0,0,0,.75),0 0 16px rgba(249,201,74,.65)}
```

### 3.4 可出牌光效、弃牌堆与舞台 `#stage.fx-starry`

```css
.hand .card.skin-starry.playable{animation:starryGlow 1.6s ease-in-out infinite alternate}
@keyframes starryGlow{
  from{box-shadow:0 0 0 1px #FFF6D8,0 0 0 3px #1B3A7A,0 0 0 5px #E8C06A,
    0 0 14px rgba(249,201,74,.45),0 10px 22px rgba(0,0,0,.5)}
  to{box-shadow:0 0 0 1px #FFF6D8,0 0 0 3px #2F55B8,0 0 0 6px #FCE89B,
    0 0 28px rgba(249,201,74,.85),0 12px 24px rgba(0,0,0,.5)}}
.hand .card.skin-starry.playable.hov,.hand .card.skin-starry.playable.sel{
  box-shadow:0 0 0 1px #FFF6D8,0 0 0 3px #2F55B8,0 0 0 7px #FCE89B,
    0 24px 46px rgba(0,0,0,.6),0 0 42px rgba(249,201,74,.8) !important}
.discard-slot .card.skin-starry{box-shadow:0 0 0 1px #FFF6D8,0 0 0 3px #1B3A7A,0 0 0 5px #E8C06A,
  0 0 22px rgba(249,201,74,.7),0 0 54px rgba(47,85,184,.35),0 14px 30px rgba(0,0,0,.55)}

/* 桌沿加群青＋鎏金双环，内圈保留翡翠绿呢与墨绿暗角 */
#stage.fx-starry .table{box-shadow:
  0 0 0 9px #0B1730,0 0 0 11px #1B3A7A,0 0 0 13px #0B1730,0 0 0 14px rgba(249,201,74,.85),
  0 0 0 16px rgba(0,0,0,.45),0 34px 70px rgba(0,0,0,.62),0 0 70px rgba(249,201,74,.22),
  inset 0 0 140px rgba(0,0,0,.55),inset 0 0 90px rgba(31,74,62,.32)}

/* 屏幕特效：星晕暖底 + 深蓝暗角 + 上升星屑（仅 transform/opacity，兼容触屏降负） */
.skin-fx.starry::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(ellipse at 50% 112%,rgba(249,201,74,.2),transparent 55%),
    radial-gradient(ellipse at 0% 0%,rgba(47,85,184,.18),transparent 45%);
  animation:emberGlow 3.4s ease-in-out infinite alternate}
.skin-fx.starry::after{content:"";position:absolute;inset:0;pointer-events:none;
  box-shadow:inset 0 0 170px rgba(7,15,34,.55),inset 0 0 60px rgba(47,85,184,.12)}
.skin-fx.starry i{top:auto;bottom:-24px;animation-name:starryRise;opacity:0;
  text-shadow:0 0 10px currentColor,0 0 3px #FFF6D8}
@keyframes starryRise{0%{transform:translate(0,0) rotate(0);opacity:0}
  14%{opacity:.95}70%{opacity:.75}100%{transform:translate(-14px,-800px) rotate(24deg);opacity:0}}
```

对应 JS 粒子分支（接在 `index.html:8257` `else if(skin==='sanlian')` 后）：

```js
else if(skin==='starry'){                       // 铬黄星芒 + 钴蓝旋涡笔触上飘
  fx.classList.add('starry');
  const cols=['#F9C94A','#FCE89B','#5C86DC','#8FB6EE','#FFF6D8'];
  for(let i=0;i<18;i++){
    const e=document.createElement('i');
    e.textContent=i%3===0?'✦':(i%3===1?'≈':'·');
    e.style.left=Math.random()*100+'%';
    e.style.animationDuration=(5.5+Math.random()*5)+'s';
    e.style.animationDelay=(-Math.random()*10)+'s';
    e.style.fontSize=(i%3===0?9+Math.random()*7:4+Math.random()*5)+'px';
    e.style.color=cols[i%cols.length];
    fx.appendChild(e);
  }
}
```

并在 `index.html:8170` 的 class toggle 链追加 `$('stage').classList.toggle('fx-starry',skin==='starry');`。

---

## 4. 头像框规格（`.frame-ring.fr-starry`）

延续一期「外圈＋三枚徽记＋慢旋虚线」的结构，但把粉白小电视换成「普鲁士蓝轮廓 / 钴蓝主环 / 鎏金压边 / 三颗同心圆星晕」，对应画中十一颗星辰的同心圆光晕；`--fc` 让 `.frame-ring.has` 的默认光晕与虚线同步改成金色。

```css
.frame-ring.fr-starry{--fc:#F9C94A;border:4px solid #1B3A7A;
  box-shadow:0 0 0 2px #E8C06A,0 0 0 4px #0B1730,
    inset 0 0 0 1.5px #F9C94A,0 0 18px rgba(249,201,74,.6),0 0 34px rgba(47,85,184,.35)}
.frame-ring.fr-starry::before{content:"";position:absolute;inset:-10px;border:0;border-radius:0;
  animation:none;opacity:1;
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='11' fill='%231B3A7A' stroke='%23F9C94A' stroke-width='1.6'/%3E%3Ccircle cx='12' cy='12' r='7' fill='none' stroke='%235C86DC' stroke-width='1.3'/%3E%3Cpath fill='%23F9C94A' d='M12 5.5l1.5 4.2 4.2 1.5-4.2 1.5L12 17l-1.5-4.3-4.2-1.5 4.2-1.5z'/%3E%3C/svg%3E") 50% 0/18px 18px no-repeat,
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='11' fill='%231B3A7A' stroke='%23F9C94A' stroke-width='1.6'/%3E%3Ccircle cx='12' cy='12' r='7' fill='none' stroke='%235C86DC' stroke-width='1.3'/%3E%3Cpath fill='%23F9C94A' d='M12 5.5l1.5 4.2 4.2 1.5-4.2 1.5L12 17l-1.5-4.3-4.2-1.5 4.2-1.5z'/%3E%3C/svg%3E") calc(100% - 1px) calc(100% - 7px)/18px 18px no-repeat,
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='11' fill='%231B3A7A' stroke='%23F9C94A' stroke-width='1.6'/%3E%3Ccircle cx='12' cy='12' r='7' fill='none' stroke='%235C86DC' stroke-width='1.3'/%3E%3Cpath fill='%23F9C94A' d='M12 5.5l1.5 4.2 4.2 1.5-4.2 1.5L12 17l-1.5-4.3-4.2-1.5 4.2-1.5z'/%3E%3C/svg%3E") 1px calc(100% - 7px)/18px 18px no-repeat;
  filter:drop-shadow(0 1px 2px rgba(11,23,48,.75))}
.frame-ring.fr-starry::after{content:"";position:absolute;inset:-4px;border-radius:50%;
  border:1.5px dashed rgba(249,201,74,.85);animation:ringSpin 18s linear infinite}
```

---

## 5. 称号规格（可直接粘进 `TITLES`）

跟一期 `triple` 同档 `legend / price:0 / toy:1`，`color` 取铬黄、`color2` 取群青，正好吃 `.title-chip.tt-legend` 的 `#fff6d8` 流光与金色外发光（`index.html:1123`），不新增称号 CSS。

```js
starry:{name:'星夜画友',rar:'legend',price:0,text:'星夜画友',color:'#f9c94a',color2:'#1b3a7a',toy:1,desc:'美术重构 · 星月夜重画限定称号（BV1th2wzXEgi 三连福利第二期）'}
```

配套两行（供落地时贴入，本文不改源码）：

```js
/* SKINS */  starry:{name:'星夜重画',rar:'legend',price:0,toy:1,desc:'星月夜重画 · 群青与铬黄笔触卡套'},
/* FRAMES */ starry:{name:'星夜画框',rar:'legend',price:0,color:'#f9c94a',toy:1,desc:'星月夜重画 · 钴蓝鎏金星环画框'}
```

`TOY_TRIPLE_PHASES` 第 2 期（`index.html:9325`）落地目标：

```js
{id:2,bvid:'BV1th2wzXEgi',label:'美术重构',uo:2000,skin:'starry',frame:'starry',chip:'starry',
 reward:'+2000 UO · 卡套「星夜重画」· 头像框「星夜画框」· 称号「星夜画友」'},
```

---

## 6. 与一期 / 三期的系列一致性，以及落地注意点

- **同机制**：`rar:'legend'`、`price:0`、`toy:1`，不进商城、盲盒与神话池；`titleMet()` 与成就 `a_frames` / `a_skins` 的过滤条件是 `!toy&&!pool`（`index.html:4306–4307`），因此加 `toy:1` 不会污染常驻收藏成就，也不会破坏一期旧存档。
- **同结构**：一期「一键三连 / 三连应援 / 三连之友」，二期「星夜重画 / 星夜画框 / 星夜画友」，都是「共用词根 + 动作 / 物件 / 身份」，三期创意工坊可套「工坊拼装 / 积木画框 / 工坊之友」之类同句式。
- **叙事连贯**：三连福利三期对应视频内容递进——一期是「应援」，二期是「把牌整个重画」（重画底纹、椭圆、牌背、桌沿光效，但保留 UNO 四色、oval、角标与轮盘作为「一眼认出旧版」的锚点），三期是「自己拼」。重制皮肤的设计通式「保留识别锚点 + 明确列出改了哪几项」在此落地。
- **与三期视觉分工**：二期曲线、旋涡、厚涂（曲），三期建议方块、榫卯、模块拼接（直），且三期主色可回到翡翠绿＋鎏金＋原木/积木色，形成「一段夜空 → 一盒积木」的对照，不抢二期的蓝黄。
- **性能兼容**：`starryRise` 只动 `transform` / `opacity`，与 `index.html:1863` 的触屏降负（冻结 `.card` 逐帧重绘型动画、保留静态描边与底图）兼容；卡片笔触全用静态渐变 + 单张内联 SVG，无额外图片请求、无滤镜链叠加。

### 落地钩子索引（均未改动）

`SKINS` `index.html:4247` · `FRAMES` `index.html:4263` · `TITLES` `index.html:4295` · 卡套 CSS 追加于 `index.html:1116` 之后 · 舞台 class toggle `index.html:8170` · 粒子分支 `index.html:8257` · 期次配置 `index.html:9325` · 福利弹窗展示样例 `index.html:3492–3497`（可把二期预览卡与头像框换成 `skin-starry` / `fr-starry`）。

---

## 7. 调研来源与影响设计的具体结论

| 来源 | 关键结论 | 对本文设计的影响 |
|---|---|---|
| ColourLex《星月夜》颜料分析 `colourlex.com/project/van-gogh-starry-night/`；PIGMENTORIA `pigmentoria.com/painting/post-impressionism/van-gogh` | 深蓝天空以人工群青为主，亮漩涡与月周是钴蓝，月周有翠绿笔触，星/月深黄为印度黄＋锌黄、外圈亮黄可能为镉黄； deliberate complementary pairs | 定下 `#1B3A7A` 群青主色、`#2F55B8` 钴蓝漩涡、`#F9C94A` 铬黄星芒、月周绿 `#849B9E` / `#1F4A3E` 桥接翡翠绿；严格「蓝大面积、黄 <5%」 |
| everyhexcode 星月夜取样 `everyhexcode.com/palettes/the-starry-night`；colorcombinations `colorcombinations.org/paintings/the-starry-night` | `#13161c` 夜黑 / `#2e4473` 漩涡蓝 / `#4b6c96` 风蓝 / `#849b9e` 月光灰 / `#9eaf9b` 辉绿 / `#baba88` 星黄；`#B19E2D` 黄占比 <1% 却是视觉重心 | 定 `#12233F`、`#4B6C96`、`#FCE89B` 的明度阶梯和黄光面积上限，保证深色调下数字仍可读 |
| 中文《星月夜》鉴赏（仪征中学、美术作品网、ArtsDot） | 短促弧形笔触层层推进构成双螺旋；厚涂 impasto 有可比拟浮雕的颜料脊线；深蓝轮廓线微颤；星体同心圆光晕；柏树垂直火焰状 | 卡面用两套 `repeating-linear-gradient` 交错方向模拟厚涂短笔触，oval 用 `repeating-radial-gradient` 做同心圆星晕，深蓝 `#0B1730` 作轮廓线，并明确「笔触停在画框内」 |
| 后印象派 Web 风格规格 `github.com/him4318/web-art-styles/.../09_postimp.md` | 3 遍分层：底色 → 按区域流场笔触 → 深蓝抖动轮廓；面板需平静不透明，漩涡放在留白处而非文字下；蓝色互补黄强调 | 卡面底纹透明度压在 ~0.2–0.3 且 `.oval` 做实底深蓝，避免漩涡干扰数字识别；描边统一 `#0B1730`＋金线 |
| 抽象表现主义风格卡 `aglaia.design/styles/abstract-expressionism/`；Color Field 规范；`designbycurio.com/zh/learn/balatro-poker-roguelike-2024` | 行动绘画＝满幅滴洒/泼溅/线网，色域＝柔和色块；禁忌精细具象、糖果色、把纹理只当边框；Balatro 的关键手法是「表现力只发生在卡片边框内，不溢出界面」，同时网格锁定保证读数 | 采用「满幅笔触肌理 + 表现性牌背」而不用写实星空截图；卡片外框和 `.face::after` 金线把笔触锁在牌内；粒子用 `✦ ≈ ·` 少量点缀而非整屏泼洒 |
| POLLOCK Cardistry Deck `premiummagic.nl/product/pollock-cardistry-deck` | 滴洒手绘合成牌背、半定制牌面、包装做成「美术馆挂画」＋画廊红点 | 牌背做成完整的「一幅小油画」而不是贴图标；头像框命名/形态取「画框」意象 |
| 王者荣耀重做皮肤盘点 `pvp.qq.com/.../newsdetail.shtml?newsid=797289`；LOL SKT T1 重制 `lol.qq.com/.../490090.shtml` | 重制需全方位重绘＋更新特效并明确「改了哪几项」，同时保留可识别旧版的锚点；重制是重讲一次故事 | 二期只重画边框/底纹/oval/牌背/舞台光效，保留四色牌面、oval、角标与万能轮盘作锚点；文案与命名紧扣「重画」 |
| 《一梦江湖》「星野梵空」`m.gaoshouyou.com/zhuanqu/947476.html`；CODM「RAM-7-星月夜」`codm.qq.com/gicp/news/887/18656470.html`；命名检索 | 星月夜已是国产游戏通用主题词：一梦江湖厚笔触＋闪钻＋玩家共创，CODM「钴蓝＋鎏金漩涡、双态视觉」 | 借「钴蓝＋鎏金漩涡」的法而不撞「星野梵空 / 星月夜」的名字；命名改走 B 站式「词根＋身份」口语路线 |
| B 站个性装扮合集 `bilibili.com/read/cv51026562`、`cv13202202`、粉丝装扮动态 | 装扮命名以「四字雅词 / 主题词＋用途 / XX之友 / 序号纪念」为主，UP 主专属与助威回馈向常用「新衣回、助力、纪念」等后缀 | 「星夜重画 / 星夜画框 / 星夜画友」沿用一期「一键三连 / 三连应援 / 三连之友」的「主题词＋动作·物件·身份」三段呼应，不堆砌「之」「序章」等书面词 |

> 说明：不同网站的《星月夜》取色数值因取样区域与压缩差异并不完全一致，本文以「群青/钴蓝大面积 + 铬黄极小面积最亮 + 深蓝轮廓」的稳定结构为准，HEX 取各来源的交集并微调到与牌馆翡翠绿＋鎏金兼容的明度。
