# 交接：三连福利二期「星夜重画」/ 三期「自由拼装」限定外观（卡在卡套视觉）

> 用途：直接整段粘给接手的模型看。写于 2027-01-01 晚。项目：UNO 翡翠牌馆（B 站 Toy）。
> 仓库：`D:/doooo/uno-jade-club`；主文件 `index.html`（单文件，约 845KB / 11370 行，入口必须 <1MB）。
> 线上：`https://www.bilibili.com/toy/FCPGUNO111/index.html`；当前工作区版本 `v2027-01-01.2762`（未提交），HEAD 是 `.2761`。

---

## 0. 一句话结论

命名、入口、奖励文案、粒子、头像框、称号、桌环的**脚手架全部已接入并可用**；**唯一没定稿的是 `starry` 与 `workshop` 两套卡套（卡面）的视觉**。前后做了三版，全没达到业主的审美要求；当前停在第 3 版的原型阶段（未写入正式 CSS）。接手要解决的就是：**在不违反下面三条硬约束的前提下，把这两套卡面做出收藏级质感。**

---

## 1. 业主的硬约束（这次交接的核心，别踩线）

1. **等级体系**：全游戏**只有神话池皮肤**（`clock` 黄铜大本钟、`hourglass` 流沙时计、`astrolabe` 星轨怀表、以及段位限定的 `rankapex`）才允许「AI 整张卡面图当牌面」。传说级（`legend`）不行——这两套都是 `legend`，所以不能拿 AI 整图当卡套，否则等级失衡、传说冒犯神话。
2. **必须能套动效**：AI 整图没法叠动效（`--motion` 的 `::after` 动件只能挂在结构/DOM 上）。卡面必须由「可叠加的层」组成：底材 + 结构（内框/圆盘/角标）+ 动效层。
3. **审美基准**：上一版被业主判为「**非常卡通**」「上限就在这里」。要的是游戏里认真设计过的收藏级资产感——有层次、有光影、有细节，不要塑料渐变、不要 Q 版剪影、不要「CSS 拼出来的感觉」。

业主原话（重要，原文照录）：
- 「我看了一下你做的预览图效果，真的有点差劲😂，感觉非常卡通……把这两版推倒重做，主要是生成的太卡通了，但想法还是差不多对的😂」
- 「如果太过于依赖 AI 生图的话，他生出来的效果确实是很不错，可问题也就来了，没办法给他分清楚等级划分，毕竟我们现在为数不多的只有在神话池子里面的皮肤才是 AI 生成的图片卡面皮肤，而且最关键的还有一个很难在上面套动效这个是你必须得注意的事情😂」

---

## 2. 两套外观的设定（业主已拍板，名字/主题不许换）

| 期 | 主题 | 卡套 id | 头衔 id（卡套/头像框/称号） | 配色板 |
|---|---|---|---|---|
| 二期 | 梵高《星月夜》重画 | `starry`（星夜重画） | 星夜重画 / 星夜画框 / 星夜画友 | 群青 `#1B3A7A`、夜蓝 `#12233F`、`#0B1730`、钴蓝 `#2F55B8`、风蓝 `#4B6C96`、铬黄 `#F9C94A`、奶黄 `#FCE89B`、白点 `#FFF6D8`、金缘 `#E8C06A` |
| 三期 | 创意工坊 · 积木拼装 | `workshop`（自由拼装） | 自由拼装 / 造物工坊 / 工坊造物师 | 紫金：`#5A43C4`、深紫 `#1A1138` / `#0C081E`、亮紫 `#B79CFF`、淡紫 `#E6DCFF`、金 `#F6D98A`、奶金 `#FFE9A8`、金影 `#8A5A1C`，加一点薄荷绿 `#7FD6A0` 做点色 |

四色牌底（红/黄/蓝/绿）+ 万能牌 + 牌背全部要成套，**四色必须一眼可辨、手机横屏小尺寸下清晰、数字与角标可读**。四色可用色：红 `#c01e32` / `#a81730`、黄 `#c98a10` / `#b97b0c`、蓝 `#1e5fc4` / `#2148b8`、绿 `#0e8f5e` / `#0b7c50`。

---

## 3. 三版路线与退稿原因（别回头走老路）

- **v1 纯 CSS**（已完成并写入 `index.html` 2819–3078 行）：`repeating-linear-gradient` 模拟笔触、积木块拼 `oval`、圆点/虚线框等。→ **业主判「非常卡通」，退稿。**
- **v2 AI 整卡**（12 张：`assets/skins/{starry,workshop}-card-{red,yellow,blue,green,wild}.webp` + `{starry,workshop}-back.webp`，未入库；原图在 `D:/doooo/2026-12-26-11-18-04/gen-art/skins2/{star-2-*,work-2-*}.png`）：AI 直接生成整张带边框+象牙盘+数字的卡面。→ **退稿**：卡通 + 违反等级体系 + 无法叠动效。**方案已弃用，这些 webp 应当删除。**
- **v3 当前（停在原型）「灰度纹理 + CSS 结构」**：
  - 资产：`assets/skins/starry-tex.webp`（73KB，360×540，厚涂旋涡灰阶笔触）、`assets/skins/workshop-tex.webp`（39KB，360×540，积木凸点底板）。源 PNG 在 `gen-art/skins2/{starry-tex.png,brick-tex.png}`，转换脚本 `tools/make-tex-assets.cjs`。
  - 做法：`.face{background:url(tex) center/cover; background-color:var(--st); background-blend-mode:overlay|multiply}` 把灰度纹理压进牌色；`face::before` 暗角+顶光；`face::after` 金框内线；`.oval` 统一改成 **82px 圆形象牙盘**（`transform:none` 复位，基类原本是 76×110 旋转 -36deg 的椭圆）+ 金/群青（或金/紫）双内环；角标奶白/奶黄带投影；牌背同材质叠色 + 单行 UNO。
  - 文件：`promo/.skins2/proto.css`（原型覆盖样式）、`promo/.skins2/proto.cjs`（渲染脚本）、`promo/.skins2/proto.png`（2x 截图，两行 10 张）。运行：`NODE_PATH="D:/doooo/2026-12-14-18-26-42/node_modules" node promo/.skins2/proto.cjs`。
  - **现状自评**：starry 行（红/黄/蓝/绿/万能/chosen/牌背）勉强能看，群青底 + 浮雕笔触 + 金框 + 象牙月盘，比 v1 强很多；但笔触在 106×156 上缩成了「浮雕地毯纹」，离星月夜那种流动感差很远。workshop 行的原型截图**被 index.html 旧 `.skin-workshop` 规则污染**（角标变紫球、oval 底下多一条紫横条、虚线框叠两层、牌背两个 UNO、凸点被旧 `face::before` 的亮紫圆点盖住）——所以 proto.png 里 workshop 比真实潜力难看。v3 未获业主明确认可，他是在我继续打磨时说「得请 GPT 回来」。

**给接手者的提示**：v3 的方向（材质 AI 只做底、结构走 CSS、可叠动效）本身符合三条硬约束，问题在**美术水准**：如何在不拿整图的前提下做出高级质感。可以继续这条线（换更好的纹理/分区贴图/装饰边条贴片），也可以另起思路——但必须满足 §1 三条。**先给业主看小样/方案再全量改。**

---

## 4. 当前卡点（诚实自评）

1. 纯 CSS 的结构层（圆角、环、内框、阴影）只能到「精致 UI 卡片」，做不出插画/油画/实体物件的厚度与光影层次。
2. starry：缺「流动笔触/星云旋涡」的动势与厚涂质感（现在只是平铺的一种纹样）。
3. workshop：只剩「紫底 + 凸点」，没有「拼装/工坊」的叙事（错位拼接的积木、卡扣、半成品、被拼起来的层次）。
4. 动效系统还没给这两套接上（见 §5，现在跑动效检查直接失败）。
5. 头像框 `fr-starry` / `fr-workshop`、桌环、屏幕特效的样式是 v1 写的，随旧 CSS 块一起待重做——业主只退回了卡面的美观度，但这几样也要跟着新卡面重画才成套。

---

## 5. 工程现状（接手必读）

### 5.1 工作树是脏的（未提交）

`git status`：`index.html` 已修改（+304/−8），另有未跟踪文件：

```
?? assets/skins/starry-back.webp / starry-card-{blue,green,red,wild,yellow}.webp   ← v2 弃用整卡，删
?? assets/skins/workshop-back.webp / workshop-card-{blue,green,red,wild,yellow}.webp ← 同上，删
?? assets/skins/starry-tex.webp / workshop-tex.webp                                ← v3 纹理，保留
?? docs/reward-phase2-design.md / reward-phase3-design.md / reward-reference-research.md  ← 旧设计文档，可参考
?? promo/.skins2/                                                                  ← 原型与试验产物，别提交（.gitignore 需补）
?? tools/apply-reward-skins.cjs / make-reward-art.cjs / make-tex-assets.cjs / preview-rewards.cjs
```

`index.html` 里已做但未提交的改动（**这些是对的，保留**）：
- `SKINS` 4509–4510 行：`starry`、`workshop` 两项（legend / price:0 / toy:1）。
- `FRAMES` 4527–4528 行：`starry`（星夜画框，color `#f9c94a`）、`workshop`（造物工坊，color `#b79cff`），均 toy:1。
- `TITLES` 4561–4562 行：`starry`（星夜画友，`#f9c94a`/`#1b3a7a`）、`workshop`（工坊造物师，`#ffe9a8`/`#5a43c4`），均 toy:1。
- `TOY_TRIPLE_PHASES` 9621–9625 行：二期 `BV1th2wzXEgi`（美术重构）、三期 `BV1Jc2azREA7`（创意工坊），各 +2000 UO + 卡套/头像框/称号。
- `applySkin()` 8435 行附近：`fx-starry` / `fx-workshop` 的 stage class 切换；8538 行起：starry 粒子 18 颗（✦/≈/·，色 `#F9C94A #FCE89B #5C86DC #8FB6EE #FFF6D8`）、workshop 粒子 18 个方块（5 个带 `.b` 圆环，色 `#B79CFF #FFE9A8 #7C5CE6 #E6DCFF #7FD6A0`）。
- 更新日志：`hc-desc` 3294 行、log 条目 3376 行、`window.__BUILD__` 11336 行（2762）。
- **旧 v1 CSS 块：2819–3078 行**（`/* ══ 三连福利二/三期限定外观（子智能体 A/B 方案落地）══ */` 起，到 `</style>` 前）。整块包含：卡面/牌背/万能/可出态/弃牌/桌环 `#stage.fx-* .table`/`.skin-fx.*`/`.frame-ring.fr-*`/`@keyframes starryGlow, workshopSnap, starryRise, workshopRise`。**重做时整块替换。**

### 5.2 卡牌 DOM（`cardHTML()`，约 5570 行）

```html
<div class="card red skin-xxx" data-t="num|skip|reverse|draw2|wild|wd4…" style="--v:N">
  <div class="face">
    <span class="corner tl">7</span>
    <div class="oval"><span>7</span></div>   <!-- 功能牌：<span class="sym">…</span> -->
    <span class="corner br">7</span>
  </div>
</div>
<!-- 牌背 -->
<div class="card back skin-xxx"><div class="face"></div></div>
<!-- 万能选色后：class 追加 chosen + red/yellow/blue/green -->
```

基类（index.html 333–380 行）：`.card` 106×156、`border-radius:13px`、`border:4px solid #fffdf7`、`overflow:hidden`；`.face` 绝对铺满；`.oval` 76×110、`rotate(-36deg)`；`.oval span` `rotate(36deg)`（**皮肤若要圆形/不旋转必须自己复位 `transform:none`**）；`.card::before` 高光叠层、`.card::after` `inset:3px` 内描边（z-index 4/3）；`.corner.tl` top8/left10、`.corner.br` 旋转 180°；`.card.back .face::before` 是 inset:6px 的框，`.card.back .face::after` 是旋转 -18° 的 "UNO" 文字。

### 5.3 动效体系（**必须接上，现在跑检查必失败**）

`assets/skins/edition.css` 是全游戏卡面动效的统一规格：
```css
.card.skin-xxx{--motion:animName Xs linear}
body .card:is(...,.skin-xxx):not(.back)::after{
  content:'';display:block!important;position:absolute;pointer-events:none;inset:auto;z-index:3;
  margin:0;border:0;border-radius:0;box-shadow:none;transform-origin:center;
  animation:var(--motion) var(--motion-phase,0s) infinite running!important}
```
现有动件范例：`sanlian`（`♥` 从手牌上浮 `cheerHeart 2.1s`）、`hourglass`（沙柱 `sandFall`）、`astrolabe/clock`（旋转星点环 `brassRotor`）、`rankapex`（星核脉冲 `crownStar`）、`arcade`（扫描线 `pixelScan`）……**只用 `transform/opacity`**，不逐帧改滤镜/背景。动效必须看得出来、但别挡数字与角标；`body.perf` 关全部卡牌动画、`body.lite` 关 `::before/::after` 动画（edition.css 用 `!important` 压过），所以轻载下这两套皮肤能只剩一个动件、其余静态也必须好看。

`tools/check-card-motion.cjs` 是验收脚本：它对所有 `epic/legend/mythic` 皮肤逐张断言「非牌背卡面必有运行中的 `::after` 动画、pointer-events:none、`perfMode` 下只允许 1 个运行中动画、弃牌堆底牌暂停/顶牌运行、商城预览运行」。**当前必然失败：`actual 11, expected 9`**——因为 `starry/workshop` 已是 legend 却没接 `--motion`，且脚本里 `assert.equal(skins.length,9)` 要改成 11。改完卡面后这脚本必须全绿。

其它要接的层：`#stage.fx-starry .table` / `#stage.fx-workshop .table`（桌沿环+桌布）、`.skin-fx.starry` / `.skin-fx.workshop` 的 `::before`（环境光/网格）、`::after`（暗角）、`i`（粒子轨迹 `@keyframes starryRise / workshopRise`）、`.frame-ring.fr-starry` / `.fr-workshop`（`::before` 装饰徽章、`::after` 旋转虚线 `ringSpin`；范例 `fr-sanlian` 1109–1116 行，`--fc` 由 JS 内联设置）。

### 5.4 原型/预览工具与踩过的坑

- 原型页必须带 `<base href="file:///D:/doooo/uno-jade-club/">`，否则 `assets/skins/*.webp` 相对路径在 `setContent` 页面里加载不到。
- 原型若把 `index.html` 的整段 `<style>` 引进来，旧 `.skin-starry/.skin-workshop` 规则会污染新样式（workshop 紫球角标/双 UNO/大凸点全是旧规则）。**先删旧块再做原型**，或者原型只加载基础卡牌 CSS。
- 牌背在皮肤里要自己控制 `::before`（框）与 `::after`（UNO 文字），别重复叠加出两个 UNO。
- `make-tex-assets.cjs`（canvas 导 webp）要求页面同源 http：脚本起本地 server、未知路径返回带 `<canvas id="c">` 的 HTML、`page.goto(base+'/x')` 后再画，否则 `toDataURL` 报 tainted。
- Playwright-core：`NODE_PATH="D:/doooo/2026-12-14-18-26-42/node_modules" node xxx.cjs`，`chromium.launch({channel:'msedge',headless:true})`。
- 混合模式试验（`promo/.skins2/tint-test.cjs`）：starry 用 `overlay`（保牌色明度+浮雕笔触）、workshop 用 `multiply`（凸点阴影清晰、色沉）；`normal/screen/hard-light/color-dodge` 过曝或发灰，别用。

---

## 6. 待办清单（接手后按序）

1. **先定方案**：出一版新卡面小样（2 色 + 万能 + 牌背足够说明问题）连同思路给业主确认，**别直接整块写进 `index.html`**。
2. 定稿后整块替换 `index.html` 2819–3078 行旧块（新卡面/牌背/万能/chosen/可出态/弃牌/桌环/屏幕特效/头像框 + 新 `@keyframes`）。
3. 在 `assets/skins/edition.css` 给两套皮肤补 `--motion` 动件（加入 `body .card:is(...)` 的 `::after` 名单），并把 `tools/check-card-motion.cjs` 的 9 改成 11；若新增原画级附加层（`>.face::after` 的 `--accent-motion`）也按现有写法接。
4. 删弃用的 v2 整卡 webp（12 个）与 `promo/skins2/out` 里相关产物；`.gitignore` 补 `promo/.skins2/`；`docs/reward-phase*-design.md`、`reward-reference-research.md` 可留可删（业主没要求保留）。
5. 重跑 `tools/preview-rewards.cjs` → `promo/.vote-test/80-rewards-preview.png` 给业主看（它把三期的卡套、头像框、称号 chip 一起渲染）。
6. 验收通过后：版本递增（2762 → 2763 或按当日日期格式），三处同步：`hc-desc`（3294）、更新日志列表（3376 行上方新增一条）、`window.__BUILD__`（11336）；并把 3376 行 2762 那条「二/三期限定外观」文案按最终落地内容改准（若仍未上线可原地改）。
7. 回归：
   ```
   NODE_PATH="D:/doooo/2026-12-14-18-26-42/node_modules" node tools/check-logic.cjs
   ... check-render.cjs / check-card-motion.cjs / test-triple-phases.cjs
   ... test-vote-ui.cjs / test-mod-workshop.cjs / test-mod-script.cjs
   ```
   另把 `<script>` 逐段抽出来跑 `node --check`。
8. `node tools/pack.mjs` 产 `release/uno-toy.zip`，复制到 `D:/doooo/2026-11-23-22-09-07/dist/uno-toy.zip`，报 md5；`git add/commit/push`（`GIT_SSL_NO_VERIFY=1 GIT_TERMINAL_PROMPT=0`，遇网络重试）；追加当日日志到 `D:/doooo/2026-12-26-11-18-04/.workbuddy/memory/2027-01-01.md`。
9. 业主自己去 B 站 Toy 后台「发布记录 → 更新」上传（约 10 分钟过审）。**Worker（联机后端）不用动。**

---

## 7. 工作规范（本项目一贯约定）

- 动手前先读相关段落与 `D:/doooo/2026-12-26-11-18-04/.workbuddy/memory/2026-12-28.md`、`2027-01-01.md` 日志，别凭印象。
- `index.html` 单文件，入口必须 < 1MB（现在 845KB，还有余量）；新资源放 `assets/` 并用相对路径（页面跑在 `/toy/<slug>/` 下，根绝对路径 `/xxx` 会白屏）。
- 严格只用「`transform / opacity` 做动效」，`body.perf` / `body.lite` 下自动降级仍好看。
- 不碰：`multiplayer/worker.js`、`multiplayer/.env`、`TOY_CFG.bvid`（此刻绑定 `BV1Jc2azREA7`，三期奖励靠它）。不要动 `SANLIAN` 一期 `sanlian` 的现有实现（它是基准，也是范例）。
- 文案不加句号、不 AI 说明书腔；给业主的汇报说清：改了什么、为什么、怎么验证的、要不要上传后台。
- 没经业主确认的视觉方案不要直接打包上线。

---

## 8. 相关文件速查

| 路径 | 说明 |
|---|---|
| `index.html` 2819–3078 | 旧 v1 样式块（待整块替换） |
| `index.html` 4509–4510 / 4527–4528 / 4561–4562 | SKINS / FRAMES / TITLES 中 starry、workshop 定义（已就位） |
| `index.html` 9621–9625 | `TOY_TRIPLE_PHASES` 二/三期配置（已就位） |
| `index.html` 8433–8570 | `applySkin()` 皮肤类切换与粒子生成（已就位） |
| `assets/skins/edition.css` | 卡面动效统一体系（`--motion`、`::after`、`--accent-motion`） |
| `assets/skins/starry-tex.webp` / `workshop-tex.webp` | v3 灰度材质（可留作起点） |
| `promo/.skins2/proto.css` / `proto.cjs` / `proto.png` | v3 原型与截图（2x，两行 10 张） |
| `tools/preview-rewards.cjs` → `promo/.vote-test/80-rewards-preview.png` | 三期限定外观预览图 |
| `tools/check-card-motion.cjs` | 动效验收（现 11≠9 必挂） |
| `tools/make-tex-assets.cjs` | 纹理 PNG → 360×540 webp |
| `D:/doooo/2026-12-26-11-18-04/gen-art/skins2/` | 素材源图（v2 整卡 `star-2-*`/`work-2-*` 已弃；v3 纹理 `starry-tex.png`/`brick-tex.png`） |
| `docs/AI交接说明.md` | 整个项目的总交接（项目结构、红线、规范），接手请先读这份 |
