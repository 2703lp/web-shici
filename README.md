# 墨韵诗心 · 中国古典诗词赏析网站

课程作业 ｜ 作者：李思远（2023001 班）

一个纯静态的中国古典诗词赏析网站，围绕“看诗—读人—玩诗”三层展开：首页按时段与节气轮换名篇，诗词页可按标题、作者、名句检索并翻面读写作背景，诗人页收录 50 位诗人小传与朝代简表，诗词雅戏提供猜诗题、补诗句、诗谜三种玩法。

## 页面

| 文件 | 页面 | 主要内容 |
| --- | --- | --- |
| `index.html` | 首页 | 水墨动态背景、时段/节气轮换的八首名篇（四列两排、翻面看创作背景）、诗词流变图谱、古琴《流水》、诗朗诵、水墨短片、作品演示 |
| `poems.html` | 诗词赏析 | 诗泉 API 检索（标题/作者/名句）、结果卡片翻面、精选赏析翻面、水墨意境短片 |
| `poets.html` | 诗人小传 | 诗人检索、生平速览卡、代表作点击展开原诗、50 人简表（由近及远、按朝代筛选） |
| `game.html` | 诗词雅戏 | 猜诗题、补诗句、诗谜，答后给解析 |
| `about.html` | 关于我们 | 站点说明与联系信息 |

## 实现要点

- **纯静态**：HTML + CSS + 原生 JS，无构建步骤，直接打开或用任意静态服务器托管。
- **写作背景**：诗泉 API 不提供创作背景，页面在检索到诗词后按“篇名 + 作者”实时联网检索（百度百科），检索不到时明确显示“暂无该诗词写作背景”，不编造内容。
- **首页轮换**：每天 05:00 / 11:00 / 17:00 各换一批，同日不重样；二十四个节气当天优先推送与节气相关的诗作。
- **交互**：卡片 3D 翻面、水墨背景随滚动位移、点击空白处荡开墨圈（`js/ink-ripple.js`）、诗人代表作点击展开。
- **配色**：以青瓷绿为主色，避开常见的米白纸感底色。

## 目录

```
├─ index.html / poems.html / poets.html / game.html / about.html
├─ css/style.css
├─ js/  main.js  home-rotation.js  ink-ripple.js  poem-backgrounds.js
│      poets-data.js  poets-page.js  poet-works.js  game-data.js  game.js
├─ audio/  liushui.ogg（古琴《流水》选段）  shilang.ogg（AI 合成诗朗诵）
├─ video/  demo.mp4（功能演示，2 分 38 秒）  ink-water.mp4（墨滴入水）
└─ images/  logo.svg  bamboo.svg  moon.svg  ink-mountain.svg  *-poster.jpg
```

## 本地运行

```bash
# 任选其一
python -m http.server 8123
npx serve .
```

然后访问 `http://127.0.0.1:8123/index.html`。直接用 `file://` 打开也能看页面，但检索与背景查询依赖网络请求，建议用本地服务器。

## 素材来源

- 古琴《流水》：Charlie Huang 演奏，CC BY 2.5，录音来自 Wikimedia Commons。
- 诗朗诵：AI 语音合成，仅用于课堂演示，非古人吟诵原声。
- 诗词正文与诗人信息：诗泉诗词 API 及公开资料整理；写作背景检索自百度百科词条。
