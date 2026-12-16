<div align="center">

# 汐屿鱼歌 · Tide Isle Song

**一座被蔚蓝大海环抱的立体手绘海岛水系与生灵互动图鉴**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=fff)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=fff)](https://tailwindcss.com/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-60fps_2D-1f6f78?style=flat-square)](#项目架构)
[![License](https://img.shields.io/badge/License-MIT-d68c3a?style=flat-square)](#开源协议)

**简体中文** · [English](./README.en.md)

<br />

<img src="./src/assets/images/island_diorama_main_1796975039861.jpg" alt="汐屿鱼歌 · 手绘海岛全景" width="880" />

</div>

---

## 项目简介

**《汐屿鱼歌》（Tide Isle Song）** 是一款基于 React、TypeScript 与 HTML5 Canvas 打造的 2.5D 手绘风格海岛生态探索与休闲垂钓互动体验。

你将化身岛上渔翁，在山湖、急流石溪、咸淡交汇的河口滩涂、珊瑚浅湾与深蓝外海之间自由漫步：观察 10 种鱼类在不同水体中的游弋生态，与 6 位性格各异的岸边小动物结下羁绊，拾取漂流瓶委托、选配专属鱼饵、与传说鱼王展开控线博弈，并在傍晚提上一盏暖光纸灯笼夜游海岛。

---

## 核心特色

- **五大递进式海岛水系与 16 种生态图鉴**
  - 覆盖 **翠玉山湖**（高山静水淡水）、**清涧石溪**（高氧急流溪涧）、**入海滩涂**（咸淡交汇河口）、**珊瑚浅湾**（热带礁盘）与 **深蓝外海**（远海深水）五大生境。
  - 收录 10 种典型鱼类、5 位水域传说鱼王与 6 位岛上动物伙伴，每处水域均配有生态观察趣问与实体知识卡片。
- **全岛自由漫步与自然交互**
  - 支持点击/点按任意可通行陆地、林间小径、木拱桥与栈桥码头自动寻路漫步，也支持桌面端 `WASD` / 方向键实时行走。
  - 与动物互动时渔翁会先走到伙伴身旁自然驻足；四帧手绘行走精灵与昼夜状态切换流畅自然。
- **节奏控线遛鱼与渔具成长系统**
  - 走到任意水岸即可就近抛竿，根据水域搭配 **水草团、溪虫、鲜虾、拟饵** 四类鱼饵提升咬钩速率与鱼王概率。
  - 鱼儿上钩后在鱼钩处实景挣扎，需通过「按住收线 / 冲刺轻放」掌控鱼线张力，收获尺寸纪录与贝壳币，用于工坊升级三阶竹竿。
- **动物羁绊与漂流瓶委托**
  - 投喂橘猫、梅花鹿、赤狐、白鹭、荷叶蛙与招潮蟹提升好感度，触发专属渔猎增益（如白鹭金纹标记必出鱼王、梅花鹿稳线降张力等）。
  - 捞取海面玻璃漂流瓶解锁海岛故事委托并领取谢礼，进度自动保存至本地。
- **昼夜氛围与提灯动态光照**
  - 一键切换 **晴日白天** 与 **傍晚点灯** 模式：暮色下渔翁改持手绘暖光灯笼，灯火随步履自然照亮四周草木与水面，并伴随萤火虫漫舞。
- **全端自适应与原生级触控体验**
  - 桌面端与移动端均深度打磨：移动端支持双指捏合锚点缩放、单指平滑拖拽、放大化触控命中容错、刘海屏安全区适配以及底部抽屉式弹窗。
- **零外部音频依赖的程序化音效引擎**
  - 内置基于 Web Audio API 的轻量合成音效，实时生成水花涟漪、甩竿风声、浮标咬钩铃声、动物呼应与起鱼欢呼音效。

---

## 操作指南

| 操作 | 桌面端（键鼠） | 移动端（触控） |
| :--- | :--- | :--- |
| **海岛漫步** | 点击可通行陆地，或按 `W` `A` `S` `D` / 方向键 | 点按陆地、小径或木桥自动寻路 |
| **视角漫游与缩放** | 鼠标左键拖拽平移，滚轮缩放，右下角重置视角 | 单指拖拽平移，双指捏合缩放，右侧缩放条微调 |
| **生灵与水域互动** | 点击鱼儿、动物、渔翁、漂流瓶或水域标记 | 点按任意生灵、漂流瓶或底部水域导航条 |
| **抛竿与控线遛鱼** | 咬钩后点击浮标/按钮，按住鼠标或 `Space` 收线 | 点按左下角快捷「抛竿」，搏斗时按住画面或「按住收线」 |
| **快捷功能** | `P` / `Esc` 暂停或返回，`M` 静音 | 顶栏一键切换漂流瓶、图鉴、傍晚点灯、静音与暂停 |

---

## 快速开始

### 环境要求

- [Node.js](https://nodejs.org/) `>= 18.0.0`
- npm / pnpm / bun 均可

### 安装与运行

```bash
# 1. 克隆仓库
git clone https://github.com/lban2049/tide-isle-song.git
cd tide-isle-song

# 2. 安装依赖
npm install

# 3. 启动本地开发服务器（默认监听 http://localhost:3000）
npm run dev
```

### 常用命令

```bash
# 类型检查
npm run lint

# 运行全部纯逻辑单元测试（24 项用例）
npx tsx --test src/game/*.test.ts

# 构建生产包
npm run build

# 本地预览生产构建结果
npm run preview
```

> 提示：在 URL 后追加 `?autostart=1` 可直接跳过标题画面进入海岛实景。

---

## 项目架构

项目采用 **UI 渲染与 60fps 仿真逻辑彻底解耦** 的模块化架构：核心寻路、水域生态、遛鱼张力、灯笼光照与多点触控算法均抽离为纯 TypeScript 模块并配有 `node:test` 单元测试，避免 React 高频重渲染干扰 Canvas 帧率。

```text
tide-isle-song/
├── index.html                  # 移动端 viewport-fit=cover 与元信息配置
├── src/
│   ├── App.tsx                 # 主舞台、HUD 布局、多点触控与生命周期调度
│   ├── index.css               # Tailwind v4 样式与海岛宣纸/木质主题变量
│   ├── assets/images/          # 手绘海岛底图与透明 PNG 角色/鱼类/动物精灵
│   ├── components/             # 响应式 HUD 卡片与移动端底部抽屉弹窗
│   │   ├── TitleOverlay.tsx
│   │   ├── HabitatCard.tsx
│   │   ├── SpeciesDetailCard.tsx
│   │   ├── FishingDuelPanel.tsx
│   │   ├── FieldGuideModal.tsx
│   │   ├── BottleQuestModal.tsx
│   │   ├── PauseModal.tsx
│   │   └── CreatureBadgeSvg.tsx
│   └── game/                   # 独立于 React 的游戏核心与单元测试
│       ├── worldData.ts        # 五大水域多边形、10 种鱼类与 6 种动物配置
│       ├── simulation.ts       # 主循环、镜头投影、碰撞命中与垂钓状态机
│       ├── canvasRenderer.ts   # 60fps 2.5D 场景绘制、水面涟漪、鱼线与暮色光罩
│       ├── gameplay.ts         # 鱼饵匹配、鱼王判定、遛鱼张力、羁绊与委托系统
│       ├── navigation.ts       # 可步行区域判定、木桥寻路与就近水域解析
│       ├── lanternLighting.ts  # 傍晚手绘灯笼锚点与暖光照明计算
│       ├── touchGestures.ts    # 双指捏合缩放、触控容错与竖屏构图算法
│       ├── spriteStore.ts      # 精灵图预加载与透明贴图索引
│       ├── soundEngine.ts      # Web Audio 程序化环境与交互音效合成
│       └── *.test.ts           # 基于 node:test 的单元测试套件
└── package.json
```

---

## 技术栈

| 类别 | 技术方案 |
| :--- | :--- |
| **前端框架** | React 19 + TypeScript + Vite 8 |
| **图形渲染** | 原生 HTML5 Canvas 2D（离屏光照合成 + DPI 自适应） |
| **样式系统** | Tailwind CSS v4 + Lucide React 图标 |
| **音效系统** | 原生 Web Audio API 程序化合成（零音频文件依赖） |
| **测试框架** | Node.js 原生 `node:test` + `tsx` |
| **本地持久化** | `localStorage` 自动存档与旧版数据迁移 |

---

## 参与贡献

欢迎通过 Issue 或 Pull Request 一起丰富汐屿海岛的生态世界（例如新增鱼类图鉴、季节天气、更多动物互动或无障碍优化）：

1. Fork 本仓库并创建你的特性分支：`git checkout -b feat/your-feature`
2. 编写代码并为新增纯逻辑补充对应的 `*.test.ts` 单元测试
3. 确保检查全部通过：`npm run lint && npx tsx --test src/game/*.test.ts && npm run build`
4. 提交 Pull Request 并附上清晰的改动说明

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
