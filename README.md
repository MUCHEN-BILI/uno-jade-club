# UNO 翡翠牌馆

> 纯免费、无广告、无充值、无属性加成的 UNO 网页牌馆。
> 经典场 / 技能乱斗 / 联机对战 / 叠叠叠（开发中），外观与 UO 全靠玩出来。

## 玩法

- **经典场**：4 人桌（1 玩家 + 3 AI），匹配颜色或数字出牌，先出完者胜。
- **技能乱斗**：开局选角色，攒蓝条放技能，牌堆混入技能牌。
- **联机对战**：Cloudflare Workers + Durable Objects，房间码 / 快速匹配，2~4 人，空位 AI 补齐。
- **UNO 叠叠叠**：规划中（见 `docs/PLAN.md` B3）。

## 运行

无需构建，纯静态：

```bash
# 任意静态服务器，例如
npx serve .
# 或
python -m http.server 8899
```

打开 `http://localhost:8899/index.html` 即可。

> 音效通过 `fetch('audio/xxx.ogg')` 加载，**必须用 HTTP 打开**（`file://` 会被浏览器 CORS 拦截）。

## 目录结构

```
index.html          游戏本体（单文件：HTML + CSS + JS + 内嵌字体）
audio/              54 个 OGG 音效（Kenney Casino Audio，CC0）
multiplayer/        联机服务端（Cloudflare Worker + Durable Object）
  worker.js
  wrangler.toml
  pages-site/       备用 Pages 部署
docs/PLAN.md        开发计划 / 模块清单 / 分批路线
assets/             封面与图标
```

## 打包上传

Toy 平台要求：**入口 HTML 解压后 < 1MB**，整包 < 50MB。

```bash
node tools/pack.mjs      # 输出 release/uno-toy.zip（只含 index.html + audio/）
```

（`docs/`、`multiplayer/`、`assets/`、`tools/` 不需要打进包。）

## 工具

- `tools/pack.mjs` — 打包上传包
- `tools/patches/` — 历史补丁脚本（幂等，已应用到 `index.html`，仅供追溯）

## 联机服务

```bash
cd multiplayer
npm install
npm run dev      # 本地 wrangler dev
npm run deploy   # 部署到 Cloudflare
```

游戏内「联机测试」面板填入你的 Worker 地址即可。`wrangler.toml` 里的域名是作者自己的部署，Fork 后请改成你的。

## 素材与致谢

- 音效：[Kenney Casino Audio](https://kenney.nl/assets/casino-audio)（CC0，可商用，无需署名）
- 字体：内嵌于 `index.html`

## 开发计划

见 [`docs/PLAN.md`](docs/PLAN.md)。

## 许可证

[MIT](LICENSE) © 2026 MUCHEN-BILI
