# 三连福利第三期 · 创意工坊专属奖励设计方案

> 绑定视频：`BV1Jc2azREA7`「我为UNO添加了创意工坊！」
> 主题：创意工坊 / 自己拼卡 / 写脚本 / AI 帮做模组；视觉关键词：**像积木一样、像沙盒一样，可随意拼装**
> 约束：三期独立、各绑一条 B 站视频、给当期整套奖励、**绝不币兑、非卖品、绝版**
> 本文档仅设计与调研，不修改 `index.html` 或任何游戏源码。

---

## 1. 三件命名

| 类型 | 中文名 | 字数 | 建议 ID | 与一期的对仗关系 |
|---|---|---|---|---|
| 卡套 | **自由拼装** | 4 | `SKINS.workshop` | 一期「一键三连」= 动作短语；三期「自由拼装」= 沙盒动作短语 |
| 头像框 | **造物工坊** | 4 | `FRAMES.workshop` | 一期「三连应援」= 应援标识；三期「造物工坊」= 创作者工坊铭牌 |
| 称号 | **工坊造物师** | 5 | `TITLES.workshop` | 一期「三连之友」= 身份称谓；三期「工坊造物师」= 创作者身份称谓 |

命名逻辑：一期三件共用词根「三连」，三期共用「拼装 / 造物 / 工坊」语义场；「自由」直接呼应沙盒可自由拼装，「造物师」呼应自己拼卡、写 JS 脚本、让 AI 帮做模组三种造物方式。均为 4–6 字，符合 B 站粉丝勋章 3–6 字符（1 汉字=2 字符）的习惯区间，无生僻字、无官方名词。

### 可直接粘进三张表的条目

`index.html:4236` `SKINS` 表内追加：
```js
  workshop:{name:'自由拼装',rar:'legend',price:0,toy:1,desc:'三连福利第三期 · 创意工坊紫金积木拼装卡套'},
```
`index.html:4253` `FRAMES` 表内追加：
```js
  workshop:{name:'造物工坊',rar:'legend',price:0,color:'#b79cff',toy:1,desc:'三连福利第三期 · 八凸点紫金工坊框'},
```
`index.html:4266` `TITLES` 的「活动限定（B站礼遇）」区块内追加（第 5 项要求，可直接粘贴）：
```js
  workshop:{name:'工坊造物师',rar:'legend',price:0,text:'工坊造物师',color:'#ffe9a8',color2:'#5a43c4',toy:1,desc:'三连福利第三期 · 创意工坊「我为UNO添加了创意工坊！」应援限定（绝版）'}
```
`toy:1` 与一期 `sanlian`/`triple` 一致，标记 B 站 Toy 渠道礼遇，不进商城、不进盲盒、不可 UO 兑换。`color2:'#5a43c4'` 会让 `.title-chip.tt-legend`（`index.html:1123`）的流光在鎏金 `#ffe9a8` 与深紫 `#5a43c4` 之间扫过，天然是紫金流光，不会撞一期粉白或二期蓝金。

---

## 2. 配色板

全部取自现有模组卡 `.card.mod-card` / `.mode-card.mod`（`index.html:2735–2758`）与全局 `--gold`（`index.html:45–47`），保证三期与创意工坊是同一套视觉血缘。

| 角色 | HEX | 现有代码出处 / 用途 |
|---|---|---|
| 主色 · 深紫砖体 | `#3B2A7A` | `.mode-card.mod` 起点色；牌背拼装底板、牌桌紫环 |
| 主暗底 · 积木阴面 | `#1A1138` | `.card.mod-card` 中段；硬边短投影、砖缝、外框第二层 |
| 极暗底 · 卡扣缝 | `#0C081E` | `.card.mod-card` 终点；最外层描边、凹槽 |
| 辅色 · 亮紫模块 | `#B79CFF` | `.card.mod-card` 描边；凸点、外框主紫线、头像框 `color` |
| 辅色 · 模块紫光 | `#7C5CE6` | 由 `.card.mod-card .oval` `#5a43c4` 提亮；发光/可出态光晕 |
| 辅色 · 深紫中心 | `#5A43C4` | `.card.mod-card .oval` 中心；称号 `color2`、凸点阴面 |
| 高光 · 鎏金 | `#FFE9A8` | `.card.mod-card .oval .sk-name` / `.corner` 字色；角标数字、凸点金边 |
| 高光 · 牌馆金 | `#F6D98A` | `:root --gold`；oval 金框、蓝图主网格、桌沿金线 |
| 塑料凸点高光 | `#E6DCFF` | `.mode-card.mod:hover` 边框；凸点顶部 1px 反光 |
| 吸附成功点缀 | `#7FD6A0` | 取自 `FRAMES.bamboo` 翡翠系；仅用于 `.playable` 可出态「咔哒吸附」绿环，面积 < 3% |

**避撞说明**
- 一期粉白 `#FB7299` / `#FFFFFF` 属于 340° 粉红 + 无彩白；三期是 265° 紫 + 45° 金，色相与色温完全分离。
- 二期梵高蓝金以群青/钴蓝（约 215°–225°）为主；三期刻意把色相压到 260°–275° 紫（`#5A43C4`、`#B79CFF`），并以**凸点 + 直角网格 + 硬边短投影**的几何语言，与星空笔触/旋涡形成结构性区分。
- 翡翠绿底 `#0C4730`–`#1F8059` 与鎏金 `#F6D98A` 继续做牌桌与 UI 主基调：三期只在外圈和牌面叠加紫金，牌桌内场仍保留翡翠绒面，不覆盖主视觉。
- 四色牌面红/黄/蓝/绿（`#e0263f` / `#f0a52e` / `#2f6fd6` / `#1fae7a`）**不被紫金覆盖**，oval 维持象牙浅底，保证数字一眼可辨。

---

## 3. 卡套视觉规格（`skin-workshop`「自由拼装」）

### 3.1 牌面结构拆解（对照 `.card` DOM，`index.html:333–360`）

| 部位 | 现有 DOM | 落地方案 |
|---|---|---|
| 牌缘 | `.card` | 8px 小圆角（积木块而非圆润纸牌）+ 紫/金/暗紫三层硬边描边，模拟「底板边缘」 |
| 底板 | `.card .face` | 26px 节距的凸点阵列 + 26px 砖缝线，叠加在四色原牌面上（106×156 ≈ 4×6 凸点格栅） |
| 角标 | `.card .corner.tl/.br` | 数字不隐藏，改为「圆形凸点上的印字」：16–22px 圆片 + 金圈 + 2px 硬边下投影 |
| 中央 oval | `.card .oval` | 取消 -36° 旋转，改为 `72×104px` 圆角 8px 的 2×3 拼接积木块；顶部两颗凸点、底部卡扣凹槽；`span` 必须 `transform:none` |
| 万能牌 | `.card.wild.skin-workshop .oval` | 四色 2×2 象限模块 + 金框卡扣槽；`.chosen.*` 沿用四色单块 |
| 内框 | `.card::after` | 由实线变蓝图定位虚线 `1.5px dashed rgba(246,217,138,.7)`，四角加 2px 金色定位铆钉 |
| 牌背 | `.card.back.skin-workshop` | 16px 细格 + 64px 主格蓝图网格；中央 2×2 拼装底板 + 空心模块卡扣 |
| 舞台 | `#stage.fx-workshop .table` | 紫金底板硬边多层描边 + 淡紫蓝图网格；翡翠绒面保留 |

### 3.2 正面 CSS（关键片段）

```css
/* ── 三连福利第三期：自由拼装 · 紫金积木卡套 ── */
.card.skin-workshop:not(.back){border-radius:8px;border-color:#5A43C4;
  box-shadow:0 0 0 1px #F6D98A,0 0 0 4px #1A1138,0 0 0 5px rgba(183,156,255,.75),
  0 3px 0 #0C081E,0 10px 20px rgba(0,0,0,.55),0 0 18px rgba(124,92,230,.42)}
.card.skin-workshop:not(.back)::before{z-index:4;
  background:linear-gradient(118deg,rgba(230,220,255,.28) 0 18%,transparent 32% 78%,rgba(12,8,30,.24) 100%)}
.card.skin-workshop:not(.back)::after{inset:5px;border-radius:4px;z-index:5;
  border:1.5px dashed rgba(246,217,138,.72);box-shadow:none}
/* 26px 节距凸点底板 + 砖缝，保留 .card.red/.yellow/.blue/.green 四色底 */
.card.skin-workshop:not(.back) .face{background:
  radial-gradient(circle at 13px 13px,rgba(230,220,255,.26) 0 4px,rgba(12,8,30,.2) 4px 5px,transparent 5.5px) 0 0/26px 26px,
  linear-gradient(90deg,transparent 0 25px,rgba(12,8,30,.28) 25px 26px,rgba(230,220,255,.18) 26px 27px,transparent 27px) 0 0/26px 26px,
  linear-gradient(transparent 0 25px,rgba(12,8,30,.28) 25px 26px,rgba(230,220,255,.18) 26px 27px,transparent 27px) 0 0/26px 26px,
  linear-gradient(160deg,rgba(59,42,122,.18),transparent 46%,rgba(12,8,30,.34))}
/* 四角金色定位铆钉 */
.card.skin-workshop:not(.back) .face::after{content:"";position:absolute;inset:2px;z-index:4;pointer-events:none;
  background:radial-gradient(circle at 4px 4px,#F6D98A 0 2px,transparent 2.5px),
    radial-gradient(circle at calc(100% - 4px) 4px,#F6D98A 0 2px,transparent 2.5px),
    radial-gradient(circle at 4px calc(100% - 4px),#F6D98A 0 2px,transparent 2.5px),
    radial-gradient(circle at calc(100% - 4px) calc(100% - 4px),#F6D98A 0 2px,transparent 2.5px)}
/* 角标 = 带数字的积木凸点（数字必须保留可读） */
.card.skin-workshop:not(.back) .corner{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:14px;color:#FFE9A8;z-index:6;
  background:radial-gradient(circle at 34% 30%,#E6DCFF 0 18%,#B79CFF 38%,#5A43C4 76%,#1A1138 100%);
  box-shadow:inset 0 -1px 2px rgba(12,8,30,.5),0 2px 0 #0C081E,0 0 0 2px #F6D98A;
  text-shadow:0 1px 1px rgba(12,8,30,.9)}
.card.skin-workshop:not(.back) .corner.tl{top:7px;left:8px}
.card.skin-workshop:not(.back) .corner.br{bottom:7px;right:8px;transform:rotate(180deg)}
/* 中央 oval = 2×3 拼接积木块，顶部双凸点、底部卡扣 */
.card.skin-workshop:not(.back) .oval{width:72px;height:104px;border-radius:8px;transform:rotate(0deg);
  background:linear-gradient(180deg,#FBF7EC 0%,#F2EAD6 100%);
  border:2px solid #F6D98A;
  box-shadow:inset 0 0 0 3px #3B2A7A,inset 0 2px 0 rgba(255,255,255,.9),inset 0 -5px 0 rgba(90,67,196,.35),
    0 3px 0 #1A1138,0 0 0 3px rgba(12,8,30,.72),0 0 14px rgba(124,92,230,.5)}
.card.skin-workshop:not(.back) .oval::before{content:"";position:absolute;left:9px;right:9px;top:-6px;height:8px;
  background:radial-gradient(circle at 12px 4px,#E6DCFF 0 4.5px,#B79CFF 4.5px 5.5px,#5A43C4 5.5px 6px,transparent 6.5px) 0 0,
    radial-gradient(circle at calc(100% - 12px) 4px,#E6DCFF 0 4.5px,#B79CFF 4.5px 5.5px,#5A43C4 5.5px 6px,transparent 6.5px) 0 0}
.card.skin-workshop:not(.back) .oval::after{content:"";position:absolute;left:12px;right:12px;bottom:0;height:4px;
  background:repeating-linear-gradient(90deg,#5A43C4 0 14px,#1A1138 14px 22px,#5A43C4 22px 36px);border-radius:0 0 3px 3px}
/* 关键：基类 .card .oval span 有 rotate(36deg)，积木块必须复位 */
.card.skin-workshop:not(.back) .oval span{transform:none;font-size:48px;
  text-shadow:0 2px 0 rgba(255,255,255,.9),0 0 0 1px rgba(26,17,56,.18)}
.card.skin-workshop:not(.back) .oval .sym{font-size:27px}
/* 四色数字沿用基类 .card.red/.yellow/.blue/.green .oval span，无需重定义 */
/* 万能牌：2×2 四色模块 + 紫金卡扣槽 */
.card.wild.skin-workshop .oval{width:72px;height:104px;border-radius:8px;
  background:linear-gradient(180deg,#33236E,#1A1138);border:2px solid #F6D98A}
.card.wild.skin-workshop .oval::before{content:"";position:absolute;inset:14px;border-radius:4px;
  background:conic-gradient(from 0deg,#E0263F 0 25%,#F0A52E 0 50%,#2F6FD6 0 75%,#1FAE7A 0);
  border:2px solid #F6D98A;box-shadow:0 0 0 2px #0C081E,inset 0 0 0 3px rgba(255,255,255,.35)}
.card.wild.skin-workshop .oval::after{display:none}
.card.wild.skin-workshop .oval span{font-size:32px;color:#FFE9A8;text-shadow:0 2px 0 #0C081E,0 0 8px rgba(12,8,30,.8)}
.card.wild.skin-workshop.chosen.red .oval::before{background:radial-gradient(circle at 35% 30%,#FF8A7A,#E0263F 60%,#7A1420)}
.card.wild.skin-workshop.chosen.yellow .oval::before{background:radial-gradient(circle at 35% 30%,#FFE08A,#F0A52E 60%,#8A5208)}
.card.wild.skin-workshop.chosen.blue .oval::before{background:radial-gradient(circle at 35% 30%,#8CC0FF,#2F6FD6 60%,#12306E)}
.card.wild.skin-workshop.chosen.green .oval::before{background:radial-gradient(circle at 35% 30%,#8AF0C0,#1FAE7A 60%,#0A5A3C)}
```

> 技术注意：`.card::before` 是光泽层、`::after` 是内框层，`.face::after` 当前未被 `.card.skin-workshop` 占用，故铆钉放 `.face::after`；`.oval::before`/`::after` 被本皮肤完全重定义，不要与 `.card.mod-card` 的 `display:none` 混用。

### 3.3 手牌可出态 / 弃牌堆 / 舞台特效

可出态的「咔哒吸附」反馈来自调研结论「放置时高亮、平时淡出」与「源接头高亮 → 目标绿色 hover」：金紫为常态卡套，能出牌时外圈闪出翡翠绿 `#7FD6A0` 吸附指示，代表「这块可以扣上」。

```css
/* 手牌可出态：snap-ready 吸附高亮 */
.hand .card.skin-workshop.playable{animation:workshopSnap 1.6s ease-in-out infinite alternate}
@keyframes workshopSnap{
  from{box-shadow:0 0 0 1px #F6D98A,0 0 0 4px #1A1138,0 0 0 5px rgba(183,156,255,.75),
    0 0 12px rgba(124,92,230,.55),0 8px 18px rgba(0,0,0,.55)}
  to{box-shadow:0 0 0 1px #FFE9A8,0 0 0 5px #1A1138,0 0 0 7px #7FD6A0,
    0 0 26px rgba(127,214,160,.85),0 0 40px rgba(183,156,255,.5),0 12px 22px rgba(0,0,0,.55)}
}
.hand .card.skin-workshop.playable.hov,.hand .card.skin-workshop.playable.sel{
  box-shadow:0 0 0 1px #FFE9A8,0 0 0 5px #1A1138,0 0 0 8px #7FD6A0,
  0 24px 46px rgba(0,0,0,.6),0 0 44px rgba(183,156,255,.9) !important}
.discard-slot .card.skin-workshop{box-shadow:0 0 0 1px #F6D98A,0 0 0 4px #1A1138,0 0 0 5px #B79CFF,
  0 0 22px rgba(124,92,230,.75),0 0 54px rgba(246,217,138,.28),0 14px 30px rgba(0,0,0,.55)}

/* 牌桌：紫金底板硬边环，内场保留翡翠绒面 + 淡紫蓝图网格 */
#stage.fx-workshop .table{background:
  linear-gradient(rgba(183,156,255,.07) 1px,transparent 1px) 0 0/24px 24px,
  linear-gradient(90deg,rgba(183,156,255,.07) 1px,transparent 1px) 0 0/24px 24px,
  radial-gradient(rgba(255,255,255,.028) 1px,transparent 1.6px) 0 0/9px 9px,
  radial-gradient(ellipse at 50% 40%,#1f8059 0%,#12613f 36%,#0c4730 66%,#072e20 100%);
  box-shadow:0 0 0 9px #1A1138,0 0 0 11px #B79CFF,0 0 0 13px #0C081E,
  0 0 0 14px rgba(246,217,138,.82),0 0 0 16px rgba(0,0,0,.45),
  0 34px 70px rgba(0,0,0,.62),0 0 70px rgba(124,92,230,.24),
  inset 0 0 140px rgba(0,0,0,.55),inset 0 0 90px rgba(59,42,122,.22)}
/* 屏幕粒子：蓝图网格平时淡出 + 方块积木碎片 */
.skin-fx.workshop::before{content:"";position:absolute;inset:0;pointer-events:none;
  background-image:linear-gradient(rgba(183,156,255,.09) 1px,transparent 1px),
    linear-gradient(90deg,rgba(183,156,255,.09) 1px,transparent 1px);
  background-size:24px 24px;
  -webkit-mask-image:radial-gradient(ellipse at 50% 50%,#000 25%,transparent 82%);
  mask-image:radial-gradient(ellipse at 50% 50%,#000 25%,transparent 82%)}
.skin-fx.workshop::after{content:"";position:absolute;inset:0;pointer-events:none;
  box-shadow:inset 0 0 170px rgba(12,8,30,.55)}
.skin-fx.workshop i{top:auto;bottom:-24px;animation-name:workshopRise;opacity:0;
  width:8px;height:8px;border-radius:2px;background:currentColor;
  box-shadow:0 2px 0 rgba(12,8,30,.7),inset 0 2px 0 rgba(255,255,255,.45);text-shadow:none}
.skin-fx.workshop i.b{width:10px;height:10px;border:2px solid currentColor;background:none;border-radius:50%}
@keyframes workshopRise{0%{transform:translate(0,0) rotate(0deg);opacity:0}
  14%{opacity:.95}70%{opacity:.75}100%{transform:translate(16px,-800px) rotate(90deg);opacity:0}}
```

对应粒子生成分支（`index.html:8257` 的 `sanlian` 分支之后新增；`index.html:8170` 的 `#stage` classList 补一行 `fx-workshop`）：

```js
  else if(skin==='workshop'){                          // 紫金积木方块 + 凸点碎片上浮
    fx.classList.add('workshop');
    const cols=['#B79CFF','#FFE9A8','#7C5CE6','#E6DCFF','#7FD6A0'];
    for(let i=0;i<18;i++){
      const e=document.createElement('i');
      if(i%5===0)e.className='b';                      // 每 5 块出现 1 个圆形凸点
      e.style.left=Math.random()*100+'%';
      e.style.animationDuration=(5.5+Math.random()*5)+'s';
      e.style.animationDelay=(-Math.random()*10)+'s';
      const s=6+Math.random()*6;e.style.width=s+'px';e.style.height=s+'px';
      e.style.color=cols[i%cols.length];
      fx.appendChild(e);
    }
  }
```

### 3.4 牌背 `.card.back.skin-workshop`

```css
.card.back.skin-workshop{border-radius:8px;border-color:#B79CFF;
  background:linear-gradient(160deg,#33236E,#1A1138 55%,#0C081E);
  box-shadow:0 0 0 1px #F6D98A,0 0 0 4px #1A1138,0 0 0 5px rgba(183,156,255,.7),
  0 3px 0 #0C081E,0 10px 24px rgba(0,0,0,.55),0 0 16px rgba(124,92,230,.45)}
.card.back.skin-workshop .face{background:
  linear-gradient(rgba(246,217,138,.24) 1px,transparent 1px) 0 0/64px 64px,
  linear-gradient(90deg,rgba(246,217,138,.24) 1px,transparent 1px) 0 0/64px 64px,
  linear-gradient(rgba(183,156,255,.16) 1px,transparent 1px) 0 0/16px 16px,
  linear-gradient(90deg,rgba(183,156,255,.16) 1px,transparent 1px) 0 0/16px 16px,
  radial-gradient(ellipse at 50% 30%,rgba(124,92,230,.35),transparent 65%)}
/* 中央 2×2 拼装底板：26px 节距凸点 + 金色定位框 */
.card.back.skin-workshop .face::before{inset:26px 16px;border:2px solid #F6D98A;border-radius:6px;
  background:
    radial-gradient(circle at 13px 13px,#E6DCFF 0 4px,#B79CFF 4px 5px,#5A43C4 5px 5.6px,transparent 6px) 0 0/26px 26px,
    linear-gradient(160deg,#3B2A7A,#1D1450);
  box-shadow:0 3px 0 #0C081E,inset 0 0 0 2px rgba(12,8,30,.8),0 0 12px rgba(124,92,230,.45)}
/* 中心空心模块卡扣 + 十字定位线 */
.card.back.skin-workshop .face::after{content:"";position:absolute;left:50%;top:50%;
  width:22px;height:22px;transform:translate(-50%,-50%);border:2px solid #FFE9A8;border-radius:3px;
  background:linear-gradient(#FFE9A8,#FFE9A8) center/10px 2px no-repeat,
    linear-gradient(90deg,#FFE9A8,#FFE9A8) center/2px 10px no-repeat,#3B2A7A;
  box-shadow:0 0 0 3px rgba(12,8,30,.7),inset 0 0 0 2px #7C5CE6}
```

---

## 4. 头像框规格（`.frame-ring.fr-workshop`「造物工坊」）

沿用 `.frame-ring`（`index.html:165`，`inset:-6px;border-radius:50%`）的圆形结构；一期用「三枚小电视图标」，三期改为**外圈 8 颗紫金积木凸点 + 旋转蓝图虚线环**，一眼能分出两期。四个正向凸点在上下左右，四个斜向凸点做 45° 卡扣，硬边 2px 下投影来自 Roblox 2006 的「短促硬边投影」规范。

```css
.frame-ring.fr-workshop{border:4px solid #5A43C4;border-radius:50%;
  box-shadow:0 0 0 2px #F6D98A,inset 0 0 0 2px #B79CFF,
  0 2px 0 #0C081E,0 0 18px rgba(124,92,230,.65)}
.frame-ring.fr-workshop::before{content:"";position:absolute;inset:-10px;border:0;border-radius:0;
  animation:none;opacity:1;
  background:
    radial-gradient(circle at 50% 5px,#E6DCFF 0 4px,#B79CFF 4px 5px,#5A43C4 5px 6px,transparent 6.5px),
    radial-gradient(circle at calc(100% - 5px) 50%,#E6DCFF 0 4px,#B79CFF 4px 5px,#5A43C4 5px 6px,transparent 6.5px),
    radial-gradient(circle at 50% calc(100% - 5px),#E6DCFF 0 4px,#B79CFF 4px 5px,#5A43C4 5px 6px,transparent 6.5px),
    radial-gradient(circle at 5px 50%,#E6DCFF 0 4px,#B79CFF 4px 5px,#5A43C4 5px 6px,transparent 6.5px),
    radial-gradient(circle at 21% 10%,#FFE9A8 0 3px,#F6D98A 3px 4px,#8A5A1C 4px 5px,transparent 5.5px),
    radial-gradient(circle at 90% 21%,#FFE9A8 0 3px,#F6D98A 3px 4px,#8A5A1C 4px 5px,transparent 5.5px),
    radial-gradient(circle at 79% 90%,#FFE9A8 0 3px,#F6D98A 3px 4px,#8A5A1C 4px 5px,transparent 5.5px),
    radial-gradient(circle at 10% 79%,#FFE9A8 0 3px,#F6D98A 3px 4px,#8A5A1C 4px 5px,transparent 5.5px);
  filter:drop-shadow(0 2px 0 rgba(12,8,30,.75))}
.frame-ring.fr-workshop::after{content:"";position:absolute;inset:-5px;border-radius:50%;
  border:1.5px dashed rgba(246,217,138,.85);animation:ringSpin 24s linear infinite}
```
`FRAMES.workshop.color:'#b79cff'` 同时供 `var(--fc)` 与大厅头像框列表色点使用，与 `.frame-ring.fr-sanlian` 的 `'#fb7299'` 形成一期/三期列表区分。

---

## 5. 称号规格

见第 1 节可直接粘贴的 `TITLES.workshop` 一行对象字面量：`text:'工坊造物师'`、`color:'#ffe9a8'`、`color2:'#5a43c4'`，`rar:'legend'`、`price:0`、`toy:1`，走 `.title-chip.tt-legend` 紫金流光。描述明确「三连福利第三期 · 创意工坊应援限定（绝版）」，与 `triple` 的「给作者视频一键三连即可获得」形成三期并列。

---

## 6. 与一期 / 二期的系列一致性

| 维度 | 一期 `sanlian` / `triple` | 二期（美术重构方向） | 三期 `workshop` |
|---|---|---|---|
| 视频绑定 | `BV1ZySEzZEeZ` 首发宣传 | `BV1th2wzXEgi` 美术重构 | `BV1Jc2azREA7` 创意工坊 |
| 色系 | 粉白 `#FB7299` + `#FFF` | 梵高星空蓝金 | 紫金 `#B79CFF` / `#5A43C4` / `#FFE9A8` |
| 符号 | 小电视 + 一键三连图标 | 星空旋涡 / 笔触 | 凸点 stud + 蓝图网格 + 模块卡扣 |
| 命名结构 | 一键三连 / 三连应援 / 三连之友 | （另一智能体定） | 自由拼装 / 造物工坊 / 工坊造物师 |
| 卡套渲染套路 | `.face` 叠层 + `.oval` 重绘 + `.wild` 特化 + `.playable` 呼吸 + `.back` 牌背 + `#stage.fx-*` + `.skin-fx.*` + `renderSkinFx` 分支 | 同套路 | 完全复用同一套 8 个挂载点，不引入新 DOM |
| 契约 | `rar:'legend'`, `price:0`, `toy:1` | 同 | `rar:'legend'`, `price:0`, `toy:1` |

一致性保证：三期都只改边框/纹理/小特效，四色牌面数字与万能四色轮盘保持可辨；都不进 `SHOP`、不进盲盒、无 UO 兑换入口；`.table` 内场翡翠绒面与本季紫金外沿共存，首页「三连福利」活动卡（`promo/.vote-test/grad-hall-0.png`）的深绿+鎏金基调不被破坏。

---

## 7. 调研来源与关键结论（及其对设计的具体影响）

| 调研结论 | 来源 | 落到本方案的具体决定 |
|---|---|---|
| 凸点（stud）不只是装饰，而是「下一块零件可以接上来」的连接意图符号；灰色凸点底面是 baseplate 而非空白画布 | Roblox (2006) 设计风格拆解，designbycurio.com/zh/learn/roblox-2006 | 牌面 `.face` 铺 26px 节距凸点阵列（约 4×6），角标做成带数字的凸点，牌背中央做 2×2 拼装底板 |
| 哑光、无高光渐变、厚实斜切/圆角硬边、短促硬边投影而非柔和氛围光晕；高饱和主色克制使用 | 同上 | 所有投影用 `0 2px 0 #0C081E` / `0 3px 0 #1A1138` 硬边；oval 与角标用浅色塑料底 + 硬边阴面，不用大面积模糊光 |
| 网格把无限空间压成有限可决策空间；**网格可见性「放置时高亮、平时淡出」**，常显会造成视觉噪音 | 《设施布局与空间规划的可玩性编码》，xmohe.com | `.skin-fx.workshop::before` 蓝图网格用 `mask-image` 径向淡出；`.playable` 才点亮翡翠绿吸附环，平时只留紫金 |
| LEGO 吸附以 Stud 为单位，X/Y 与 Z 可取不同步长；Blocchi「Snap to Studs」、源接头橙色高亮 → 目标绿色 hover；Brick Studio 拒绝覆盖与无支撑悬空 | LeoCAD SnapGrid wiki；github.com/renansilvarodrigues/Blocchi；github.com/shenzhepei/brick-studio | 牌面统一 26px 凸点节距、oval 72×104 保持整块比例；可出态用 `#F6D98A`（源）→ `#7FD6A0`（目标吸附成功）的两段色反馈 |
| 官方建造指南以 4x4 / 4x16 / 8x8 / 16x16 地基 + Snap Mode 高亮可放置区；LEGO Brick Grid 强调准确网格吸附步长 | LEGO Fortnite Odyssey 进阶建造指南；LEGO G.A.M.E. Brick Grid Island starter template | oval 用 2×3 模块块、牌背 2×2 底板、万能牌 2×2 四色象限，尺寸全部落在同一模数上 |
| Blueprint 风格 UI：18px 网格 + 大格主线、切角、虚线分隔、四角定位十字标（crosshair），「让界面像工程图纸」 | fam-tools.com/oxstudio/themes/blueprint；Tabletop Creator Grids & MacOS 更新日志 | `.card::after` 虚线内框 + 四角金色定位铆钉；牌背 16px/64px 双层蓝图网格 + 中心十字卡扣；头像框 `::after` 旋转虚线环 |
| LEGO Ideas「Pixel~Art」使用白底 60% + 黑 28% + 灰 13% 的受限调色板，并附空白 64×64 blueprint 网格纸供先规划再拼 | beta.ideas.lego.com/product-ideas/364bb05e | 中央 oval 保持象牙浅底而非深紫满铺，确保 UNO 四色数字在「积木块」上仍清晰可辨 |
| UGC 创作者限定外观的通行做法是限量/渠道绑定 + 免费或体验内领取（Roblox UGC Limited、游戏内兑换码、Builder Badge 需完成探索解锁），运营话术强调「Limited Drop / 仅此一波 / 加入第一波」 | Roblox 官方新闻（Builder Badge）、Roblox 交易指南、bloxodes UGC Limited、bloxstatus、Salvaje UGC Studios | 三件全部 `price:0` + `toy:1` 渠道绑定，称号 desc 写明「应援限定（绝版）」，与一期「绝不币兑、非卖品」契约一致 |
| B 站粉丝勋章名 3–6 字符（1 汉字=2 字符）、不可重名、不用官方名词；高辨识度命名多为身份/圈层标签、实物/物品类或谐音双关，且由粉丝投票一次性定名 | B 站直播帮助中心《粉丝勋章》；B 站专栏 cv5929065、cv536807、cv18369242 | 三件名控制在 4–5 字，采用「动作 / 标识 / 身份」三段式（自由拼装 / 造物工坊 / 工坊造物师），与一期「一键三连 / 三连应援 / 三连之友」同结构 |

### 视觉基调核对（已用 ViewImage 逐张确认）
- `assets/events/mode-vote.webp`、`assets/salon/event-vote.webp`：深翡翠绿 `#0C4730` 绒面 + 鎏金花边宝箱 + 吉祥物，字体与装饰均为金色曲线花纹；三期紫金只作「外圈模块与卡套」，不替换这一底子。
- `assets/cover.png`：UNO 鎏金标题 + 四色牌扇形 + 翡翠暗纹，四色牌辨识度最高；本方案因此坚持四色底不被紫金覆盖。
- `promo/.vote-test/grad-hall-0.png`：大厅深绿底、金线卡片、右侧「三连福利」粉色小卡；三期上线时该卡可换紫金缩略图，与粉色一期卡并列形成系列感。

---

## 8. 落地检查清单（供实现者，本方案未执行）

1. `index.html:4236–4296` 追加 3 条表项（`SKINS.workshop` / `FRAMES.workshop` / `TITLES.workshop`）。
2. 卡套与头像框 CSS 放在 `index.html:1099` 一期 `sanlian` 区块之后，避免被后续 `.card.back` / `.frame-ring` 规则覆盖。
3. `index.html:8170` `#stage` classList 增加 `fx-workshop`；`index.html:8270` 附近 `renderSkinFx` 增加 `workshop` 粒子分支。
4. 自测四色数字 + 万能四色轮盘可读性、手牌 `.playable` 吸附高亮、`body.perf` 下 `.skin-fx` 隐藏后牌面仍完整（`index.html:1806`）。
