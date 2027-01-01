# 交给 GPT：三连福利一期「一键三连 / 三连应援」美术重做（对齐二/三期）

> 直接整段粘给接手二/三期的那个模型即可。它刚做完的二期「星夜重画」和三期「自由拼装」业主很满意，现在需要把**一期**拉到同一水准。

---

## 一、为什么要改

三连福利拆成三期，一期 `BV1ZySEzZEeZ`（首发宣传，1500 UO + 卡套「一键三连」+ 头像框「三连应援」+ 称号「三连之友」）、二期 `BV1th2wzXEgi`、三期 `BV1Jc2azREA7` 现在是并排展示的。二/三期重做后质感明显高一档，一期还是 2026 年底那套粉白渐变 + 内联 SVG 小图标的旧实现，放一起断档。业主原话：「那一期就不够看了呀，那让那些老玩家们怎么想…看来一期的三连主题的也得改😂」

所以这一轮的目标不是「修一下一期」，而是：**让已经领过一期奖励的老玩家觉得「我这套元老款一点不比后面差」**。

---

## 二、标杆：直接照二/三期的工艺来做

先读这几个文件，它们就是你上一轮定下的标准，**风格密度、工艺水平、动效级别全部向它对齐**：

- `assets/skins/rewards.css` —— 二/三期全部样式：六格雪碧图 `--slot`（0/20/40/60/80/100% / `600% 100%`）、CSS 内框/角标/中心圆盘、可拆动件挂 `::after`
- `tools/paint-reward-layers.cjs` —— **离线 Canvas 程序绘制**（固定 `seed=17` 伪随机、`impasto()` 厚涂笔触、`metal()` 金属渐变、`glow()/spark()`），产出 `*-ground.webp` 六格底材 + 可拆装饰件 `*-comets / *-latch / *-mount / *-ring.webp`。**画布内不画数字、角标、任何文字**，字全由 CSS 叠
- `assets/skins/edition.css` 的 `--motion` 段 —— 每张非牌背卡必须有运行中的 `body .card:is(...,.skin-xxx):not(.back)::after` 动件，只用 `transform/opacity`
- `tools/preview-reward-pair.cjs` 与 `promo/reward-pair/preview.png` —— 用真实 `cardHTML()` 渲染的三期并排验收图（含小尺寸横屏行）
- `tools/check-card-motion.cjs` —— 当前断言 11 款高稀有度皮肤动效，已包含 `sanlian`

**硬约束（和二/三期一样，别破）**
1. **纯程序绘制，不用 AI 生图**，也不要 AI 整图卡面；三连主题是 `legend`，等级上不能冒犯神话池。
2. 四色红/黄/蓝/绿 + 万能（未选色 / chosen 四色）+ 牌背全成套，缩到横屏小尺寸仍一眼可辨、数字与角标清晰。
3. 卡面必须是「六格底材 + CSS 结构 + 独立动件」分层，能挂 `--motion`，轻载 `perf/lite` 降级仍好看。
4. 只改外观，**不动领取逻辑与存档**：`TOY_TRIPLE_PHASES[0]`、`SAVE.toyGifts.phases`、`TOY_CFG.bvid`、发奖/三连检测、Worker 服务器数据一律不碰；老玩家已领一期不重发、不重判。

---

## 三、一期的主题语言与现状

**主题**：B 站「一键三连」——点赞（大拇指）、投币（硬币）、收藏（星星），加 B 站粉 / 小电视元素。
**配色**：B 站粉 `#fb7299`、桃粉 `#ff9dbb`、浅粉白 `#ffd3e1`、奶白 `#fff6f8`，可引入暖金 / 玫瑰金 / 珠光白提升「实体收藏品」质感（**别做成 Q 版大图标堆砌，也别卡通**）。
**命名不变**：卡套 `SKINS.sanlian`「一键三连」、头像框 `FRAMES.sanlian`「三连应援」、称号 `TITLES.triple`「三连之友」（注意称号 id 是 `triple`，不是 `sanlian`）。

**现有旧实现（待替换）**：
- `index.html` 约 1051–1116 行：整段内联 `.card.skin-sanlian` / `.card.wild.skin-sanlian` / `.card.back.skin-sanlian` / `.frame-ring.fr-sanlian` / `@keyframes sanlianGlow` / `.skin-fx.bili` / `@keyframes biliRise`
- `assets/skins/edition.css` 45 行与 53 行：`.card.skin-sanlian{--motion:cheerHeart 2.1s ease-out}` 与 `body .card:is(...,.skin-sanlian,...):not(.back)::after` 的 `♥` 上浮动件
- `index.html` 约 8184 行 `applySkin()` 的 `fx-sanlian` 切换，约 8271 行 `skin==='sanlian'` 的 `.skin-fx.bili` 粒子（16 颗 ★/♥/●）
- `#stage.fx-sanlian .table` 桌沿粉白环
- 展示位：`promo/reward-pair/` 三期并排预览、`tools/preview-rewards.cjs` 三期限定外观预览

---

## 四、具体要做的

1. **绘制新分层资产**：在 `tools/paint-reward-layers.cjs` 里扩展（或另起一个同风格脚本，固定种子保证可复现），产出：
   - `assets/skins/sanlian-ground.webp`：六格 600% 宽底材（红/黄/蓝/绿、万能、牌背），同样**不含文字与牌号**，粉白+玫瑰金材质做出压纹/珠光/缎带/烫金层次，四色底漆清楚可辨
   - 可拆装饰件（如 `sanlian-badge.webp` / `sanlian-ring.webp` 头像框 / 三连金属徽章等），给 `::after` 动件和头像框用
2. **样式迁移**：在 `assets/skins/rewards.css` 加 `.card.skin-sanlian` / `.card.back.skin-sanlian` / `.frame-ring.fr-sanlian` 规则，**同时把 `index.html` 1051–1116 行旧内联 CSS 整块删干净**（否则新旧规则互相打架，像之前的原型污染）；保留 `applySkin()` 的 `fx-sanlian` / `.skin-fx.bili` class 名与粒子生成逻辑，只按新风格调色/形状。
3. **动效**：复用 `edition.css` 已有的 `sanlian` `--motion` 名单，把 `cheerHeart` 换成更配新材质的一期动件（例如三连徽章依次点亮 / 星币闪光 / 小电视天线脉冲，仍只用 `transform/opacity`），确保在 `perf/lite` 下只留一个运行动画、静态也好看。
4. **配套**：`#stage.fx-sanlian .table` 桌沿、`skin==='sanlian'` 屏幕粒子、`TITLES.triple` 称号 chip（当前是通用 `tt-legend` 流光金边，可不动或加专属样式但别影响其它称号）按新材质统一。
5. **三期并排预览**：把 `tools/preview-reward-pair.cjs` 从 `['starry','workshop']` 扩成三期 `['sanlian','starry','workshop']`（对应 `01 / 02 / 03`，一期标题「一键三连」、头像框「三连应援」、称号用 `TITLES.triple`），出 `promo/reward-pair/preview.png` 给业主一眼对比。

---

## 五、怎么验收

- 三期并排预览图 `promo/reward-pair/preview.png`（含底部小尺寸横屏行）发给业主确认
- `NODE_PATH="D:/doooo/2026-12-14-18-26-42/node_modules" node tools/check-card-motion.cjs` 11 款全过
- `tools/test-dev-skins.cjs` 全过（开发者「预览全部外观」可装备 `sanlian` 并看到动效，且零存档/云端/服务器写入）
- 全套回归：`check-logic.cjs`、`check-render.cjs`、`test-triple-phases.cjs`、`test-vote-ui.cjs`、`test-mod-workshop.cjs`、`test-mod-script.cjs`
- 版本号递增（当前 `v2027-01-01.2763` → `2764`），三处同步：`hc-desc`、更新日志列表新增条目、`window.__BUILD__`
- `node tools/pack.mjs` → 同步 `D:/doooo/2026-11-23-22-09-07/dist/uno-toy.zip` → `git add/commit/push`
- 不上传 Toy 平台，留给业主手动更新；Worker 不用动

---

## 六、可直接用的本地看动效入口

刚给开发者菜单加了「预览全部外观」开关：设置 → 诊断与存档 → 开发者选项 → 预览全部外观 → 商城里装备「一键三连」即可进牌桌看实际动效；该开关纯内存生效、不写存档与云端，适合边改边看。
