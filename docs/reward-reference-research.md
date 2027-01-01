# 「UNO 翡翠牌馆」三连福利二期/三期限定外观 · 外部参考调研报告

> 调研性质：**只读外部参考调研**。本报告未修改任何游戏源码或设计文档；对项目文件的读取仅用于核对现有命名与视觉基线，避免建议撞名。
> 调研日期：2027-01-01 · 执行：子智能体 C
> 项目基线（读自 `index.html:4240-4300`、`index.html:9320-9330`、`docs/AI交接说明.md`）：翡翠绿 + 鎏金「复古牌馆」；三连福利拆三期各绑一条视频，一期「首发宣传」已发卡套「一键三连」/头像框「三连应援」/称号「三连之友」（粉白 `#fb7299`），二期「美术重构」、三期「创意工坊」当前仅发 2000 UO、外观位留空（`skin:'' / frame:'' / chip:''`）。全项目原则：**纯免费、无广告、无充值、无属性加成**，非卖品、只认 B 站一键三连。

---

## 一、B站 / 国内游戏圈：UP 主应援限定、粉丝勋章、多期纪念外观的惯例

### 1.1 命名：怎么让多期既成系列又不撞

| 结论 | 证据与来源 |
|---|---|
| **B站粉丝勋章是短词、拟人化、带「粉丝人格」**：名称长度 3~6 字符（1 汉字=2 字符）、不可纯数字、不可重复、不可含官方名词；首次免费设置，改名 20 硬币且 90 天冷却、需人工审核。 | [B站直播帮助中心](https://link.bilibili.com/p/help/index#/audience-fans-medal)、[粉丝勋章规则页](https://live.bilibili.com/p/html/live-app-fanspanel/rules.html)、[粉丝勋章详细指南 cv5929065](https://www.bilibili.com/read/cv5929065/) |
| **多期系列靠「四字意境词 + 期数」建立，而不是把「第 N 期」写进单品名**。B站装扮/收藏集惯用「IP×主题名」+ 引号四字词（如「闪耀时刻」「晴行纪行」「丹青一梦」），期数用「第一弹/第二弹」「周年庆」标记；称号则多为四字意境短句（「丹青一梦」「一笔丹青绘江湖」「猎人传承」）。**本项目现状已符合这一骨架**：一期三件单品均为四字主题词，期数写在活动日志/横幅里。 | [B站个性装扮收藏集梳理 cv26524059](https://www.bilibili.com/read/cv26524059/?jump_opus=1)、[限定称号百科](https://baike.baidu.com/item/%E9%99%90%E5%AE%9A%E7%A7%B0%E5%8F%B7/68633342)、[一梦江湖联动第二弹 / 丹青一梦相关报道](https://news.qq.com/rain/a/20260108A05XKX00) 交叉可见「第二弹」用法 |
| **系列感更可靠的载体是「应援色 / 视觉母题」而非词缀**。印象色源自日韩偶像应援文化，官方统一公布并用于手灯等周边以快速识别身份（初音 `#39C5BB`、洛天依 `#66CCFF`、乐正绫 `#EE0000`）；成功的多款设计会给每款「性格 + 色阶」设定（如檀健次二巡应援棒六款按炭火焰色分档、各有名字）。**本期可借的做法**：保持「翡翠+鎏金」母题不变，三期各换一个**主题材质层**（粉白 → 油彩 → 蓝图），既是一套又不撞。 | [萌娘百科「印象色」](https://moegirl.uk/index.php?diff=cur&oldid=68226&title=%E5%8D%B0%E8%B1%A1%E8%89%B2)、[网易：1668 一套的应援棒全网吵架](https://www.163.com/dy/article/LF9URST20556Q0G1.html) |
| **命名可由粉丝征集 → 投票定稿**，这是应援圈最常见的定名流程（SNH48 宋昕冉应援会粉丝勋章名即「征集→多选投票→公示变更」）。但本项目已有明确主题方向，建议只对称号做轻量投票，避免拖慢上线。 | [SNH48-宋昕冉应援会动态](https://m.bilibili.com/opus/336947060616360129) |
| **「非卖品」措辞在中文游戏圈的惯用对应**：游戏圈对「只能活动获取、不可直接买、不可交易」更常说「绝版 / 不可获取 / 不再返场 / 无法交易」，「非卖品」多见于线下满赠语境；称号则明确写「通过限时活动获取、活动结束后绝版」。建议二期三期文案写「**三连专属 · 不可购买 / 不进商城 / 不折现**」，不滥用「绝版」二字。 | [限定称号百科](https://baike.baidu.com/item/%E9%99%90%E5%AE%9A%E7%A7%B0%E5%8F%B7/68633342)、[腾讯新闻：原神 FES 588 满赠与唯一收藏编码](https://new.qq.com/rain/a/20260108A05XKX00)、[一梦江湖满赠 CDK 案例](https://news.qq.com/rain/a/20260108A05XKX00) |

### 1.2 玩家对「非卖品限定」的心理预期

| 结论 | 证据与来源 |
|---|---|
| **限定 ≠ 绝版是主流默认预期；相反，「不可交易 = 身份契约」才是非卖品被珍视的原因**。王者官方把「限定」定义为「限期上架 + 不定期返场」，并公开「首发到首次返场至少 1 年、直售返场不超 2 次」的硬规则；玩家因此把"有明确规则"视作诚意。非卖品/赠品因不可转让而被读成「身份证明」，天然反感商品化。 | [王者荣耀官网：浅析限定皮肤究竟在限定什么](https://pvp.qq.com/m/m201706/news.html?tid=598388)、[TapTap：光有实力还不够？王者职业选手联名被嫌](https://www.taptap.cn/moment/868528773782307107?group_id=57035)、[腾讯新闻：当米哈游叠纸玩家开始感谢黄牛](https://news.qq.com/rain/a/20251110A058B800?refer=cp_1009) |
| **「只认三连、不设额外付费/抽取门槛」本身就是最大好感点**。B站装扮圈大量争议来自「编号按购买时间排序 → 靓号溢价 → 脚本抢前排 → 每账号限购十套被囤号」；而 A-SOUL 与罗小黑采用「每账号限购一套」被社区公认为防炒的正解。本项目零付费、每账号一套，直接避开整条雷链。 | [B站专栏 cv16405436：为什么我们要理性消费](https://www.bilibili.com/read/cv16405436)、[B站专栏 cv7797586：个性装扮获取攻略](https://www.bilibili.com/read/cv7797586)、[B站动态：看到部分粉丝装扮有感 cv17652581](https://m.bilibili.com/opus/684621180246687794)、[A-SOUL 每周 QA cv11838000](https://www.bilibili.com/read/cv11838000) |
| **写明规则比模糊稀缺更稳**：「必须自己抽才计入收集奖励」这类限制若事前写清，玩家会接受并当作玩法一部分；事后变动或前后口径不一（「二创奖励并非限定绝版」后又售卖）则会被原话反击。 | [超炮T收藏集详解 cv26524059](https://www.bilibili.com/read/cv26524059/?jump_opus=1)、[A-SOUL 每周 QA cv11838000](https://www.bilibili.com/read/cv11838000) |

### 1.3 哪些做法容易招骂（按与本项目相关性排序）

1. **「限定/典藏」名不副实**：贴高标准标签却只换配色、无实打实视觉差异，被批「强行限定」「星典藏名不副实」。[LOL 国服强行限定盘点](https://egameinsider.com/p/p84p9a800bac)、[伽罗星典藏特效首爆与玩家热议](https://news.qq.com/rain/a/20260619A06JE400)
2. **编号/靓号/集齐机制催生黄牛与身份攀比**：B站装扮编号按购买时间排序、官方甚至被指拿 0001 号拍卖；原神 FES 满赠生日编被炒到 2 万+乃至「10 万防拍价」。[NGA 讨论](https://nga.178.com/read.php?page=1&rand=324&tid=47068823)、[腾讯新闻：原神谷子](https://new.qq.com/rain/a/20260108A05XKX00)、[B站专栏 cv16405436](https://www.bilibili.com/read/cv16405436)
3. **稀缺叙事自我打脸**：宣称限量却放量（嘉然二期 88 万套一周仅售 6.6 万），或「绝版」后又返场/加量。[B站专栏 cv16405436](https://www.bilibili.com/read/cv16405436)、[B站动态 cv651595321309134905](https://m.bilibili.com/opus/651595321309134905)
4. **美术外包/同人图审核翻车**：2026 年 B站联名装扮出现采用争议同人图、画师言行被扒、与前两期质量落差大等问题，玩家要求原创性审查与官方同步宣传。[NGA 讨论 tid=47068823](https://nga.178.com/read.php?page=1&rand=324&tid=47068823)
5. **应援色/专属名与既有 UP 或游戏撞车**引发「蹭/抄」争议；B站平台层已用「名称不可重复」做硬约束。[B站直播帮助中心](https://link.bilibili.com/p/help/index#/audience-fans-medal)、[萌娘百科「印象色」争议](https://moegirl.uk/index.php?diff=cur&oldid=68226&title=%E5%8D%B0%E8%B1%A1%E8%89%B2)

---

## 二、梵高《星月夜》与后印象派：色板、笔触、构图与 UI 转译

### 2.1 一手依据：颜料检测（不是吸管色）

MoMA 馆藏（1889 年 6 月，73.7 × 92.1 cm，编号 472.1941）与罗切斯特理工学院（RIT）多光谱成像颜料制图（Zhao / Berns / Taplin / Coddington, SPIE 6810, 2008）给出唯一有实验支撑的一层：

| 画面区域 | 实测主要颜料 |
|---|---|
| 星辰周围深蓝天空 | 人造群青（artificial ultramarine） |
| 旋涡亮蓝天空、月亮周围 | 钴蓝（cobalt blue） |
| 月亮周围浅蓝绿笔触 | 翠绿（emerald green） |
| 星月深黄 | 印度黄 + 锌黄 |
| 星月周围亮黄 | 可能为镉黄 |
| 丝柏褐色枝干 / 绿色 | 生褐（burnt umber）/ 可能为普鲁士蓝 + 生褐或某种黄 |

来源：[MoMA《The Starry Night》馆藏条目](https://moma.org/collection/works/79802?)、[MoMA 音频导览逐段描述](https://moma.org:/audio/playlist/3/4289)、[ColourLex：RIT–MoMA 颜料分析](https://colourlex.com/project/van-gogh-starry-night/)、[Pigmentoria：梵高调色板与技术](https://pigmentoria.com/painting/post-impressionism/van-gogh)

> **重要提醒**：研究团队模拟的是清漆氧化变黄前的原貌；19 世纪天然树脂清漆氧化会让蓝色发绿、画面泛琥珀旧调。**从网图吸管吸到的"复古色"很可能只是氧化结果**，不要把「旧化琥珀调」当设计目标。

### 2.2 可用 HEX / RGB 设计取色（各来源为重构/提取，互不统一）

| 用途 | 色名 | HEX | RGB | 来源 |
|---|---|---|---|---|
| 极深夜空 | Deep Midnight Blue | `#0A1628` | 10,22,40 | [Famous Art Color Palettes](https://abacktools.com/tools/design/color-tools/famous-art-color-palettes) |
| 深空群青 | Ultramarine | `#1A3A5C` | 26,58,92 | 同上 |
| 钴蓝 | Cobalt Blue | `#2C5F8A` | 44,95,138 | 同上 |
| 星芒黄 | Golden Yellow | `#E8B82A` | 232,184,42 | 同上 |
| 月色白 | Pale Moonlight | `#F5E6B8` | 245,230,184 | 同上 |
| 丝柏绿 | Cypress Green | `#1A3A2A` | 26,58,42 | 同上 |
| 暖赭 | Warm Ochre | `#C4943A` | 196,148,58 | 同上 |
| 云白 | Cloud White | `#E8E0D0` | 232,224,208 | 同上 |
| 梵高通用夜空蓝 | Starry Night blue | `#1A3A7A` | 26,58,122 | [Pigmentoria](https://pigmentoria.com/painting/post-impressionism/van-gogh) |
| 梵高通用向日葵铬黄 | Sunflower chrome | `#E8C020` | 232,192,32 | 同上 |
| 丝柏绿（另版） | Cypress green | `#2A4A2A` | 42,74,42 | 同上 |
| 画布米（文本承托） | Surface | `#F6EFE0` | 246,239,224 | [web-art-styles 09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md) |
| 深蓝文字/勾边 | Text/Contour | `#1B2A78` | 27,42,120 | 同上 |
| 强调铬黄（建议） | Accent | `#F2C14E` | 242,193,78 | 同上 |
| 实测采样低饱和版 | Night Black / Swirl Blue / Wind Blue / Moonlit Gray / Glow Sage / Star Yellow | `#13161C` / `#2E4473` / `#4B6C96` / `#849B9E` / `#9EAF9B` / `#BABA88` | 见链接 | [everyhexcode：维基图采样](https://everyhexcode.com/palettes/the-starry-night)（附 WCAG 对比度矩阵，如 `#BABA88` on `#13161C` = 9.03:1 AAA） |

后印象派用色逻辑补充：梵高刻意用**互补色对**（黄对紫、蓝对橙）制造视觉颤动；高更/综合主义（掐丝法）用**平涂纯色块 + 少量粗轮廓线 + 近二维分区**，是后印象派里最容易安全转成 UI 语法的部分；塞尚用**平行斜向短笔触 + 冷暖色温**而非明暗塑造层次。[Pigmentoria](https://pigmentoria.com/painting/post-impressionism/van-gogh)、[Britannica: Synthetism](https://www.britannica.com/art/Synthetism)、[优设：从大师作品借鉴配色](https://www.uisdc.com/color-matching-from-artists)

### 2.3 标志性笔触与构图元素（MoMA 一手描述）

- **三段式骨架**：天空占画面约 2/3（动），下部 1/3 村落丘陵（静），左侧巨型丝柏作前景垂直立柱连接天地——「**骨架静、表层动**」是转译时不显俗气的总钥匙。[MoMA 音频导览](https://moma.org:/audio/playlist/3/4289)
- **方向即形式**：数百道短促、厚涂、有方向的笔触，弯曲平行排列构成翻滚气流；丘陵是对角蓝笔触；笔触方向直接描述形体与运动。[Pigmentoria](https://pigmentoria.com/painting/post-impressionism/van-gogh)、[《星月夜》赏析](http://www.lhspedu.com.cn/ggys/ysxx_ggys/14163.html)
- **10 颗星的同心圆光晕**：饱和黄/橙核心 → 浅绿过渡 → 深蓝天空；右上黄色新月同样有黄绿蓝环绕笔触；金星为带白光晕的金球。[MoMA 音频导览](https://moma.org:/audio/playlist/3/4289)
- **深蓝抖动勾边 + 火焰状丝柏**：村落用灰、黑、蓝、锈褐直线/斜线，小黄方块点出窗灯；丝柏是全画最暗、离观者最近的要素。[MoMA 馆藏条目](https://moma.org/collection/works/79802?)

### 2.4 转译成卡片 / UI 装饰而不显俗气（交叉验证规则）

俗气不来自色彩本身，而来自「把整幅画当贴纸平移到界面上」。综合三份独立资料，得到一致约束：

1. **只取 1–2 个机制，不照搬整幅画**：旋涡光晕 / 火焰状垂直剪影 / 有向短笔触 / 平涂色块+粗勾边，四选一至二。[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)
2. **色板压缩、降饱和 10–20%**：主+辅+中性不超 3 色系；60% 底 / 30% 面 / ≤5% 高饱和强调，只留一个"跳色"；夜空蓝作氛围层不作信息层。[莫兰迪配色实践](https://paletteget.com/zh/colors/morandi)、[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)
3. **装饰用图形不用图片**：旋涡做 SVG 细线弧（透明度 6–12%，仅在卡片一角露 1/4 弧）；星点做**同心圆柔光晕**而非四角星/闪光 emoji；丝柏做垂直剪影分隔线；笔触肌理压在底纹层、永不压文字。笔触若铺满整页会变"地毯"、压住文字必糊。[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)
4. **文本层用安静不透明面板**：09_postimp 明确判语「作为长时间背景过于吵闹，除非面板是安静且不透明的」；用画布米色 `#F6EFE0` 承托文字，深蓝 `#1B2A78` 勾边。深底黄字属高风险组合，需实测对比度。[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)、[everyhexcode 对比度矩阵](https://everyhexcode.com/palettes/the-starry-night)
5. **动效克制**：画里一切在动，UI 只让**一处**缓慢呼吸（周期 8–12s、位移 2–4px），尊重 `prefers-reduced-motion`。[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)
6. **三条典型俗气路径**：整幅画做背景+黑色半透明遮罩；黄蓝对半分区；用临摹笔迹描边文字（改用平涂粗勾边更干净）。[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)、[莫兰迪配色实践](https://paletteget.com/zh/colors/morandi)

---

## 三、积木 / 模块化 / 沙盒：UI 落地元素与「去儿童玩具化」

### 3.1 底层骨架：一切挂在同一个模块单元 `u` 上

积木视觉真正的底层不是砖块贴图，而是**凸点网格**：圆柱形凸起阵列定义基本模块单元，宽/长/高全为整数倍，是这套风格里的"排版基线网格"。落地时定一个 `u`（建议 8px），卡框厚、凸点直径、凸点间距、圆角全部绑定同一比例；**卡牌与头像框共用同一套 `u`**，连接件才能"扣进"头像框，世界观才成立。不这样做就会变成"随便画几个圆疙瘩"。[Design by Curio：乐高经典风格](https://designbycurio.com/zh/learn/lego-classic)

### 3.2 可落地元素清单（按卡牌 / 头像框粒度）

| 元素 | 具体参数与用法 | 来源 |
|---|---|---|
| **凸点 studs** | 仅出现在**一条边**（上边或顶角），直径 1u、间距 2u；用于稀有度**数量编码**或"可嵌套"提示（上沿留 3 个空位）；空槽位压到 8–12% 不透明度。哑光、低对比、静态，**不做高光塑料球、不铺满四边**。 | [Design by Curio](https://designbycurio.com/zh/learn/lego-classic) |
| **卡扣 snap / clip** | 只画**接缝**（半圆凹槽 + 对应凸舌）：卡框左凹口、右凸舌，手牌相邻排列时真的对齐；头像框四角各留 1u 挂件位。吸附动效用 90–140ms ease-out 机械贴合 + 2–4px 微震，**禁止弹簧回弹**。 | [Switchyard Design Direction](https://github.com/ctkrug/switchyard/blob/main/docs/DESIGN.md) |
| **网格 / 底板 baseplate** | 8px 小格 @5% 白 + 80px 大格 @10% 白双级网格，或 4–6% 青蓝图线；卡片透明面用同色系半透明 + 12px blur + 1px @30% 白边，读起来像"覆在图纸上的描图纸"。 | [StyleKit: Blueprint](https://www.stylekit.top/en/styles/blueprint) |
| **蓝图线 blueprint** | 尺寸标注线 1px 白@50%、两端 4px 垂直刻度、中间 10px 等宽数字；辅助虚线 1px 4px线/4px空@25%白，只用于指明关联，**绝不纯装饰**；左上角 `FIG. 01` 图号、四角十字准星/定位角标；45° 切角或缺口替代圆角；头像框可做 3 层 45° 错开的"分解视图"。 | [StyleKit: Blueprint](https://www.stylekit.top/en/styles/blueprint)、[ox_inventory Blueprint 主题](https://fam-tools.com/oxstudio/themes/blueprint) |
| **字体与排版** | 几何无衬线（Space Grotesk 600–700）+ 等宽数字（JetBrains Mono），字距 0.16em 大写标签；**绝不用圆体**（Fredoka / Nunito / Baloo 是玩具预设标配）。 | [StyleKit: Blueprint](https://www.stylekit.top/en/styles/blueprint)、[Switchyard](https://github.com/ctkrug/switchyard/blob/main/docs/DESIGN.md)、[Playful/toy-like preset](https://github.com/massipetro/app-ui-slopless/blob/main/references/presets/playful.md) |
| **圆角、阴影、材质** | 面板 0–6px 圆角、small chip 3px；深度靠 `0 1px 0 rgba(255,255,255,.04) inset, 0 8px 24px rgba(0,0,0,.45)` 分层影，**不要 20–50px 大圆角 + 双内阴影"吹胀软胶"**；不混材质（金属+糖果+木质+像素混一套最先崩）。 | [Switchyard](https://github.com/ctkrug/switchyard/blob/main/docs/DESIGN.md)、[界面图谱：黏土风](https://gongfpp.github.io/interface-atlas-web/styles/claymorphism)、[Playful/toy-like preset](https://github.com/massipetro/app-ui-slopless/blob/main/references/presets/playful.md) |
| **卡牌 / 头像框专用** | 5:7 竖卡（750×1050）；数值/图标做成独立可移动"插座"；卡名条、类型条、描述区以**缝隙**而非花纹分隔；稀有度升级=**加零件**而非换颜色；头像框叠信息不超 2 层，并提供 64/32px 简化版（只留描边+一个切角，否则凸点虚线会变噪点）。 | [Fantasy RPG UI Kit 设计哲学](https://zss-game-lab.itch.io/fantasy-rpg-ui-kit-card-game-expansion-psd/devlog/1463488/launching-the-fantasy-rpg-card-expansion)、[Design by Curio](https://designbycurio.com/zh/learn/lego-classic) |

### 3.3 「太像儿童玩具」的成因与对策

玩具气质来自一组**同时出现**的配方：糖果粉彩/高饱和三原色 + 大圆角 + 圆体字 + 弹性缓动 + 高光塑料球 + emoji。拆掉其中 2–3 项，气质就落到「工具/工程」一侧。[Design by Curio](https://designbycurio.com/zh/learn/lego-classic)、[Skills UI: Kawaii UI Design](https://skillsui.app/blog/kawaii-ui-design)、[Playful/toy-like preset](https://github.com/massipetro/app-ui-slopless/blob/main/references/presets/playful.md)

| 玩具触发器 | 改成 |
|---|---|
| 红黄蓝三原色全饱和同时出现 | 冷色（翡翠深绿/深蓝）为主，暖色（鎏金）只给标注/卡扣，同屏最多一个高饱和色 |
| 20–50px 大圆角 + 膨胀双影 | 0–6px 圆角 + 分层影与内高光 |
| 圆体/泡泡字 | 几何无衬线 + 等宽数字，层级靠字重字号 |
| 弹簧/bouncy 缓动 | 90–200ms ease-out 机械贴合；微震 + 一次短闪替代弹跳 |
| 高光塑料/果冻质感 | 哑光、平面填充、无渐变 |
| 凸点铺满四边、亮球 | 单边、低对比、只做计数编码 |
| 砖块轮廓大量印在背景上 | 读来像"服装造型"而非系统应用；改用网格和颜色说话 |
| emoji / 爱心星星满天飞 | 图号、尺寸标记、图例等信息性符号 |

**两条路线分水岭**：「工程制图」= 蓝图底 + 全等宽 + 0 圆角 + 凸点退化为定位点（最不玩具，但情绪偏冷）；「实体模块」= 哑光塑料 + 6px 圆角 + 暗唇边 + 机械扣合（更亲和，须靠冷色主调 + 等宽数字 + 无弹跳把玩具感压回去）。共通底线：**网格先立，颜色服务语义，装饰必须有功能理由，动效服务于状态变化而非取悦**。[StyleKit: Blueprint](https://www.stylekit.top/en/styles/blueprint)、[Design by Curio](https://designbycurio.com/zh/learn/lego-classic)

---

## 四、B站 Toy / bilibilitoy 公开做法（只读浏览）

| 结论 | 来源与证据 |
|---|---|
| **平台官方把「三连解锁」列为 Toy 的核心站内能力之一**：可读取视频点赞/投币/收藏，以及关注、老粉、粉丝勋章、充电状态，做「分层剧情或老粉专属内容」；另有 5 个榜位的排行榜、云存档、全站共享存档、结果卡与二维码分享。 | [Toy 平台介绍（官方）](https://bilibili.com/toy/intro)、[界面新闻：B站 Toy 与充电/共享存档](https://m.jiemian.com/article/15480232.html) |
| **Toy 定位是「UP 主给粉丝手搓玩具的新鲜店铺 / 年度礼物」**，2026 年 10 月中旬公测，截至 12 月 18 日近 1.5 万件作品、累计体验量破 2 亿次、月活千万量级；公开发布即收录 Toy 广场，无试玩量门槛。平台**暂不提供游玩流量分成，不支持直接内购或第三方广告**——这与本项目「纯免费、无充值」定位天然一致。 | [Toy 平台介绍](https://bilibili.com/toy/intro)、[百度百科「Toy」](https://baike.baidu.com/item/Toy/68182777)、[界面新闻](https://m.jiemian.com/article/15480232.html) |
| **官方对「自定义一键三连」的做法是「给粉丝惊喜感」**：UP 主自定义蓄力/成功小动画与感谢语，且**只有粉丝能看到自定义版，非粉丝看到普通版**；内测显示设置后互动率、三连率显著提升。这佐证「三连专属视觉反馈 + 身份可见性」是 B站语境最舒服的应援表达。 | [B站创作君：UP 主自定义一键三连内测开启](https://m.bilibili.com/opus/762095209073868801) |
| **同类「三连 / B站联动」应援奖励命名参考**：和平精英 × B站「云舟少主-三连出金了」头像框；奥拉星《重返奥拉攻略站》「专属一键三连纪念头像框」（每角色 ID 仅 1 次）；暗区突围 × bilibili「三连奖杯」「一键三连挂饰」「喷漆-点赞」。共同点是**用四字/短句带「三连」记忆点 + 单次领取限制**，不堆「限定/典藏/绝版」词。 | [腾讯网：和平精英苏尔南暴富节](https://new.qq.com/rain/a/20260807A0CZ3N00)、[奥拉星攻略站 cv44929440](https://www.bilibili.com/read/cv44929440)、[TapTap：暗区突围 × bilibili](https://m.taptap.cn/moment/489498527739675190) |
| **风险事实（只读观察，供防作弊预期管理）**：公开第三方模块显示 Toy 的三连/充电检查曾为纯前端判断，可被覆盖 `window.fetch` / `window.toy` 伪造，无服务端二次校验。[BiliToyBypass 说明](https://github.com/Xposed-Modules-Repo/io.github.yumiao_dev.toybypass)、[GreasyFork: 去掉检测三连脚本](https://greasyfork.org/en/scripts/608050-bilibili-toy-%E5%8E%BB%E6%8E%89%E6%A3%80%E6%B5%8B%E7%82%B9%E8%B5%9E%E6%8A%95%E5%B8%81%E6%94%B6%E8%97%8F%E4%B8%89%E8%BF%9E)。**结论：正因无法靠技术杜绝绕过，就更不该给外观附加稀有度、编号、排行榜或强度价值——把定位守在"情感纪念"最稳。** | 同上 |

> 说明：未发现 Toy 广场内「UP 主应援限定卡套/头像框」有统一公开模板或标准化命名规范；上述为平台能力说明与 B站站内同类联动奖励的公开做法交叉印证。全程仅只读浏览，未做任何账号操作。

---

## 五、可直接采纳的具体建议

### 5.1 二期「美术重构」（抽象派油画 / 星月夜唯美感）

**命名避坑基线（读自 `index.html:4240-4300`）**：现有卡套含「星轨怀表」「陨星熔核」「流沙时计」，头像框含「星辉之环」「鎏金藤蔓」「鎏金齿轮」，称号含「钟楼守夜人」「星」类词较多；二期应**避开「星轨/星辉/陨星/鎏金X/X之环」**，也别用「第二期」做单品名。

1. **色板：以「深翡翠夜空 + 鎏金星芒 + 画布米」三色系落地，不铺纯蓝大底。** 推荐值：底 `#102339`（项目已有活动底色）或 `#0A1628`；过渡钴蓝 `#2C5F8A`；丝柏深绿 `#1A3A2A` 对接翡翠 `#2FAE7A`（只做 5% 细线/微光）；星芒鎏金 `#E8B82A` / `#F2C14E` 对接现有 `#c9963f` / `#ffe9a8`，面积 ≤5%；文字承托用画布米 `#F6EFE0` / `#FFF3CF`，深蓝字 `#1B2A78`。**禁用**：大面积 `#1A3A7A` 主底、`#E8C020` 满屏、紫色渐变。来源：[Famous Art Color Palettes](https://abacktools.com/tools/design/color-tools/famous-art-color-palettes)、[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)、[everyhexcode](https://everyhexcode.com/palettes/the-starry-night)
2. **元素：只取「同心圆光晕 + 有向短笔触」两个机制，用 SVG 图形而非整幅画贴图。** 卡套右上/左下露 1/4 弧旋涡（1px 细线、间隔不等、透明度 6–12%），星点做同心圆柔光晕（不做四角星/闪光 emoji）；NB 数字牌框保留翡翠金骨架，只在牌角加一笔短促斜向油彩笔触。头像框用「火焰状丝柏垂直剪影」作左右对称的竖向支撑，呼应画中连接天地的立柱。来源：[MoMA 导览](https://moma.org:/audio/playlist/3/4289)、[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)
3. **气质：用「骨架静、表层动」避免俗气。** 牌面文字区与数字保持安静不透明（画布米/深翡翠底 + 深蓝字，实测对比度 ≥7:1），笔触只在边角装饰层；动效只保留一处缓慢光晕呼吸（8–12s、2–4px），`prefers-reduced-motion` 下关闭。来源：[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md)、[莫兰迪配色实践](https://paletteget.com/zh/colors/morandi)
4. **命名建议（四字意境词、单品不带期数）**：卡套「**旋光夜语**」或「**柏影油彩**」；头像框「**星涡画框**」或「**柏焰环**」；称号「**一笔重构**」或「**重绘夜色**」。避开与一期「一键三连/三连应援/三连之友」的「三连」字缀雷同，也避开「之友/守夜人」后缀；期数「第二期·美术重构」写在活动页描述而非外观名里。来源：[限定称号百科](https://baike.baidu.com/item/%E9%99%90%E5%AE%9A%E7%A7%B0%E5%8F%B7/68633342)、[B站收藏集命名惯例 cv26524059](https://www.bilibili.com/read/cv26524059/?jump_opus=1)
5. **文案与权益口径**：明确写「三连福利第二期专属 · 不可购买、不进商城、不折现」，同时保留一期外观可继续正常使用；**不做编号、不做集齐三套解锁额外奖励、不写「绝版」**，避免把纯纪念物炒成身份攀比物。来源：[王者荣耀限定规则](https://pvp.qq.com/m/m201706/news.html?tid=598388)、[A-SOUL QA](https://www.bilibili.com/read/cv11838000)、[B站专栏 cv16405436](https://www.bilibili.com/read/cv16405436)

### 5.2 三期「创意工坊」（积木 / 沙盒 / 自由拼接）

**命名避坑基线**：项目已有游戏模式名「创意工坊」（`index.html:3523`），皮肤/头像框/称号**不要直接叫「创意工坊」**；头像框还须避开「鎏金齿轮」「钟楼齿轮」「黄铜铆钉」的机械命名域。

1. **定 `u=8px` 模块单元，卡牌与头像框共用**：卡框厚 2u、凸点直径 1u、凸点间距 2u、圆角 0–6px；卡面 5:7 竖幅，卡名条/数值区以**缝隙**分隔而非花纹；9-slice 出图便于任意拉伸。来源：[Design by Curio](https://designbycurio.com/zh/learn/lego-classic)、[Fantasy RPG UI Kit](https://zss-game-lab.itch.io/fantasy-rpg-ui-kit-card-game-expansion-psd/devlog/1463488/launching-the-fantasy-rpg-card-expansion)
2. **色板：蓝图冷底 + 翡翠网格 + 鎏金标注（替换蓝图橙）。** 底 `#102339`；双级网格 8px 白@5% + 80px 白@10%，或翡翠线 `#2FAE7A` @5–8%；辅助线 `#7FE3D4`（项目已有）；唯一暖强调用鎏金 `#c9963f` / `#ffe9a8` 给卡扣高亮与尺寸标注，**不放 `#ff6b35` 蓝图橙、不放红黄蓝高饱和三原色**。来源：[StyleKit: Blueprint](https://www.stylekit.top/en/styles/blueprint)、[Switchyard](https://github.com/ctkrug/switchyard/blob/main/docs/DESIGN.md)
3. **元素：凸点只做语义、卡扣只画接缝、蓝图线必须有功能理由。** 卡套上沿一条边放 3 枚哑光低对比凸点（呼应"三连" triple 隐喻），不铺四边、不做亮球；卡框左凹槽 + 右凸舌，手牌相邻排列时真对齐；头像框四角各留 1u 挂件缺口 + 左上角 12px 等宽图号 `FIG. 03` + 四角十字准星；辅助虚线只指向部件关联，不做纯装饰。动效 90–140ms ease-out 机械贴合 + 2–4px 微震，**禁弹簧回弹**；64/32px 小头像框另出简化版（只留描边 + 一个切角）。来源：[StyleKit: Blueprint](https://www.stylekit.top/en/styles/blueprint)、[ox_inventory Blueprint](https://fam-tools.com/oxstudio/themes/blueprint)、[Switchyard](https://github.com/ctkrug/switchyard/blob/main/docs/DESIGN.md)
4. **字体与去玩具化检查**：标题几何无衬线、所有数字等宽，大写标签字距 0.16em；**禁圆体、禁 20px+ 大圆角、禁膨胀双内阴影、禁 emoji 与弹跳动效**。一句验收标准：去掉凸点后这张卡仍须成立（网格与结构撑得住），否则就是贴上去的玩具皮。来源：[Playful/toy-like preset](https://github.com/massipetro/app-ui-slopless/blob/main/references/presets/playful.md)、[Skills UI: Kawaii](https://skillsui.app/blog/kawaii-ui-design)、[Design by Curio](https://designbycurio.com/zh/learn/lego-classic)
5. **命名建议**：卡套「**拼格秘匣**」或「**榫金方格**」；头像框「**接榫方框**」或「**卡扣金框**」；称号「**一格一牌**」或「**自由拼牌人**」。避开「小小建造师/积木达人/乐高/玩具」等童趣词，也避开「工坊」与现有模式重名；期数「第三期·创意工坊」仅写在活动说明。来源：[B站限定称号命名惯例](https://baike.baidu.com/item/%E9%99%90%E5%AE%9A%E7%A7%B0%E5%8F%B7/68633342)、[B站粉丝勋章规则](https://link.bilibili.com/p/help/index#/audience-fans-medal)

### 5.3 三期共用的「系列识别」最小约定

- 三期共享同一枚**「三连」三格记号**（可用 3 枚凸点 / 3 段笔触 / 3 个角标三种材质各译一次），让老玩家一眼认出是同一福利序列，而不必靠重复「三连」两字命名；这与官方自定义三连「只有粉丝能看到专属反馈」的身份逻辑同向。[B站创作君](https://m.bilibili.com/opus/762095209073868801)
- 每期视觉**只改变材质层，不改变翡翠+鎏金主色配比**，避免三期凑齐后像三套不同游戏。[萌娘百科「印象色」](https://moegirl.uk/index.php?diff=cur&oldid=68226&title=%E5%8D%B0%E8%B1%A1%E8%89%B2)

---

## 六、明确指出：哪些流行做法**不适合**本项目

| 流行做法 | 为什么不适合「UNO 翡翠牌馆」 |
|---|---|
| **收藏集编号 / 靓号 / 生日编 / 全服限量编号名册**（B站装扮、原神 FES 满赠） | 本项目是**非卖品、零付费、不交易**，编号无交易土壤却会凭空制造「前排/特殊数字」地位差与刷号动机；且 Toy 三连检测曾为纯前端可绕过，编号一旦可伪造即瞬间贬值并招骂。[cv16405436](https://www.bilibili.com/read/cv16405436)、[腾讯新闻：原神谷子](https://new.qq.com/rain/a/20260108A05XKX00)、[BiliToyBypass](https://github.com/Xposed-Modules-Repo/io.github.yumiao_dev.toybypass) |
| **「集齐三期解锁隐藏款 / 全图鉴奖励」+ 抽奖/盲盒化获取** | 与「三连福利任选投、每期整套、互不干扰」的现有承诺相悖；超炮T收藏集「必须自己抽才计入」式规则在非付费场景只会显得刁难，且违背「不跨期判断谁有旧款」的设计。[超炮T收藏集详解](https://www.bilibili.com/read/cv26524059/?jump_opus=1)、[index.html:9320](../../index.html) |
| **「绝版 / 限量 / 限时返场」稀缺营销叙事** | 体量小、纯免费，没有二级市场可供炒作；喊「绝版」却日后补发会直接被社区原话反击（A-SOUL QA 先例），而承诺绝版又挡不住后来者抱怨「入坑晚了」。[A-SOUL QA](https://www.bilibili.com/read/cv11838000)、[燕云十六声绝版皮肤困局](https://news.17173.com/z/yy16s/content/05222025/003906333.shtml) |
| **整幅《星月夜》做卡背/横幅背景 + 黑遮罩、黄蓝对半、旋转星空粒子+闪粉** | 与翡翠绿+鎏金「复古牌馆」基调冲突（蓝黄大面积会盖掉翡翠识别色），且是 2.4 节公认的三条「梵高式俗气」路径；小体量 UI 框内细节会糊成一团。[09_postimp](https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md) |
| **乐高原色三色全饱和 + 大圆角 + 圆体字 + 弹跳动效 + 砖块贴图铺底（含黏土风/糖果风预设）** | 直接把三期做成「儿童玩具」，与「复古牌馆」的材质质感（象牙纸艺/黄铜/墨玉/珐琅）彻底断裂；且与设计文档中「绝不能素」的层次感诉求不同——工程感靠网格与细部，不靠糖果色堆料。[Design by Curio](https://designbycurio.com/zh/learn/lego-classic)、[界面图谱：黏土风](https://gongfpp.github.io/interface-atlas-web/styles/claymorphism)、[Skills UI: Kawaii](https://skillsui.app/blog/kawaii-ui-design) |
| **标准蓝图橙 `#ff6b35` + 全等宽字 + 0 圆角「纯工程制图」路线** | 蓝图橙与鎏金 `#c9963f` 会撞成两套互抢的暖色；纯等宽+0圆角过冷，与牌馆的复古温度不合。应把标注色换鎏金、保留少量 4–6px 圆角与衬线/几何标题。[StyleKit: Blueprint](https://www.stylekit.top/en/styles/blueprint)、[Switchyard](https://github.com/ctkrug/switchyard/blob/main/docs/DESIGN.md) |
| **付费档位词（典藏/星典藏/星传说）、充电分档解锁、皮肤属性加成** | 平台 Toy 不直接变现且本项目明定无充值、无属性加成；套用商业品质档位词而无对应视觉跃迁，正是「名不副实」投诉高发点。[界面新闻：Toy 商业化现状](https://m.jiemian.com/article/15480232.html)、[伽罗星典藏争议](https://news.qq.com/rain/a/20260619A06JE400) |
| **同人图 / 外包画师直接拿来当官方限定** | 2026 年 B站联名装扮已出现画师言行争议与质量落差；本项目三连外观是作者本人对粉丝的回馈，宜保持统一手绘/矢量原创，确保三期同一画风。[NGA tid=47068823](https://nga.178.com/read.php?page=1&rand=324&tid=47068823) |

---

## 七、来源索引（按主题）

**B站机制与应援惯例**
1. https://link.bilibili.com/p/help/index#/audience-fans-medal
2. https://live.bilibili.com/p/html/live-app-fanspanel/rules.html
3. https://www.bilibili.com/read/cv5929065/
4. https://m.bilibili.com/opus/762095209073868801
5. https://m.bilibili.com/opus/336947060616360129
6. https://moegirl.uk/index.php?diff=cur&oldid=68226&title=%E5%8D%B0%E8%B1%A1%E8%89%B2
7. https://www.bilibili.com/read/cv26524059/?jump_opus=1
8. https://www.bilibili.com/read/cv16405436
9. https://www.bilibili.com/read/cv7797586
10. https://m.bilibili.com/opus/684621180246687794
11. https://m.bilibili.com/opus/651595321309134905
12. https://www.bilibili.com/read/cv11838000
13. https://nga.178.com/read.php?page=1&rand=324&tid=47068823
14. https://baike.baidu.com/item/%E9%99%90%E5%AE%9A%E7%A7%B0%E5%8F%B7/68633342

**游戏圈限定心理与争议**
15. https://pvp.qq.com/m/m201706/news.html?tid=598388
16. https://news.qq.com/rain/a/20260108A05XKX00
17. https://news.qq.com/rain/a/20251110A058B800?refer=cp_1009
18. https://www.taptap.cn/moment/868528773782307107?group_id=57035
19. https://egameinsider.com/p/p84p9a800bac
20. https://news.qq.com/rain/a/20260619A06JE400
21. https://news.17173.com/z/yy16s/content/05222025/003906333.shtml
22. https://www.163.com/dy/article/LF9URST20556Q0G1.html
23. https://new.qq.com/rain/a/20260807A0CZ3N00
24. https://www.bilibili.com/read/cv44929440
25. https://m.taptap.cn/moment/489498527739675190

**星月夜 / 后印象派**
26. https://moma.org/collection/works/79802?
27. https://moma.org:/audio/playlist/3/4289
28. https://colourlex.com/project/van-gogh-starry-night/
29. https://pigmentoria.com/painting/post-impressionism/van-gogh
30. https://abacktools.com/tools/design/color-tools/famous-art-color-palettes
31. https://everyhexcode.com/palettes/the-starry-night
32. https://github.com/him4318/web-art-styles/raw/refs/heads/main/references/styles/09_postimp.md
33. https://www.britannica.com/art/Synthetism
34. https://www.uisdc.com/color-matching-from-artists
35. http://www.lhspedu.com.cn/ggys/ysxx_ggys/14163.html
36. https://paletteget.com/zh/colors/morandi

**积木 / 蓝图 / 去玩具化**
37. https://designbycurio.com/zh/learn/lego-classic
38. https://www.stylekit.top/en/styles/blueprint
39. https://github.com/ctkrug/switchyard/blob/main/docs/DESIGN.md
40. https://fam-tools.com/oxstudio/themes/blueprint
41. https://github.com/massipetro/app-ui-slopless/blob/main/references/presets/playful.md
42. https://skillsui.app/blog/kawaii-ui-design
43. https://gongfpp.github.io/interface-atlas-web/styles/claymorphism
44. https://zss-game-lab.itch.io/fantasy-rpg-ui-kit-card-game-expansion-psd/devlog/1463488/launching-the-fantasy-rpg-card-expansion

**B站 Toy 平台**
45. https://bilibili.com/toy/intro
46. https://baike.baidu.com/item/Toy/68182777
47. https://m.jiemian.com/article/15480232.html
48. https://github.com/Xposed-Modules-Repo/io.github.yumiao_dev.toybypass
49. https://greasyfork.org/en/scripts/608050-bilibili-toy-%E5%8E%BB%E6%8E%89%E6%A3%80%E6%B5%8B%E7%82%B9%E8%B5%9E%E6%8A%95%E5%B8%81%E6%94%B6%E8%97%8F%E4%B8%89%E8%BF%9E
