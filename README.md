# 生物制药实验流程导航

面向生物制药方向学生的实验流程导航网站（纯静态站点）。

- 技术栈：Astro + TypeScript（实验依赖图用 Mermaid 客户端渲染），纯静态渲染，无后端、无数据库、无登录。
- 所有实验数据以 JSON 文件形式存放在 `data/experiments/`，页面只读渲染，**新增实验只需添加一个 JSON 文件**。

## 快速开始

```bash
npm install
npm run dev
```

启动后浏览器访问终端提示的本地地址（默认 `http://localhost:4321`）。

其他命令：

```bash
npm run build     # 构建静态产物到 dist/
npm run preview   # 本地预览构建产物
```

## 部署到 Cloudflare Pages

本站为纯静态站点（`astro.config.mjs` 已配置 `output: 'static'`），构建产物全部在 `dist/`，可直接托管到 Cloudflare Pages（免费套餐即可）。

**方式一：连接 Git 仓库（推荐，自动构建 + 自动部署）**

1. 把本项目推送到 GitHub / GitLab 仓库。
2. 登录 Cloudflare Dashboard → 左侧「Workers & Pages」→「Create」→「Pages」→「Connect to Git」→ 选择仓库。
3. 构建配置：

| 配置项 | 值 |
| --- | --- |
| 框架预设 | Astro |
| 构建命令（Build command） | `npm run build` |
| 输出目录（Build output directory） | `dist` |
| 环境变量 | `NODE_VERSION` = `22` |

> `NODE_VERSION=22` 用于指定构建环境使用 Node 22（`package.json` 已声明 `engines.node >= 22`）。本项目无 API Key、无数据库，**无需其他环境变量**。

**方式二：手动拖拽上传（不连 Git）**

1. 本地执行 `npm run build`，生成 `dist/` 目录。
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Upload assets → 把整个 `dist/` 文件夹拖入上传区。
3. 部署完成后得到一个 `https://<项目名>.pages.dev` 地址，即可访问分享。

> 注意：`dist/` 内所有 CSS/JS/图片已使用标准绝对路径（`/favicon.svg`、`/_astro/...`），无需额外配置 `base`。

## 目录结构

```
bioexperiment-nav/
├── astro.config.mjs          # Astro 配置（output: static）
├── tsconfig.json
├── package.json
├── public/                   # 静态资源（favicon 等）
├── data/
│   └── experiments/          # ★ 实验数据（每个实验一个 JSON）
│       ├── pcr.json
│       ├── agarose-gel-electrophoresis.json
│       ├── western-blot.json
│       ├── cell-passage.json
│       └── plasmid-extraction.json
└── src/
    ├── env.d.ts
    ├── layouts/
    │   └── Layout.astro      # 全局布局（页头/页脚/导航/全局样式）
    ├── components/
    │   └── ExperimentCard.astro  # 首页实验卡片
    ├── lib/
    │   ├── types.ts          # 数据模型类型定义
    │   └── experiments.ts    # 只读加载 data/experiments/*.json
    ├── styles/
    │   └── global.css        # 全局样式（响应式、无 UI 框架）
    └── pages/
        ├── index.astro       # 首页（卡片列表 + 筛选 + 搜索）
        ├── learning-path.astro  # 学习路径页（由易到难时间轴 + 实验依赖图）
        ├── tools.astro       # 工具箱（PCR 体系 / 离心换算 / 核酸稀释计算器）
        ├── progress.astro    # 我的进度（学习状态看板）
        ├── 404.astro         # 404 页面
        └── experiments/
            └── [slug].astro  # 实验详情页（动态路由 + 检查清单 + 结果分析 + 常见问题排查）
```

## 数据模型

每个实验 JSON 需包含以下字段（完整定义见 `src/lib/types.ts`）：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | 唯一标识，用于 URL |
| `name` | string | 实验名称 |
| `direction` | `'分子' \| '细胞' \| '蛋白' \| '综合'` | 实验方向 |
| `difficulty` | `'入门' \| '中等' \| '进阶'` | 难度 |
| `tags` | `string[]` | 标签（用于首页快捷筛选，如 基因工程 / 核酸提取 / 无菌操作） |
| `search_keywords` | `string[]`（可选） | 搜索关键词（英文名 / 缩写 / 拼音 / 拼音首字母，供模糊搜索用） |
| `estimatedTime` | string | 预计耗时 |
| `purpose` | string | 实验目的 |
| `principle` | string | 实验原理 |
| `steps` | `{ title, description, note? }[]` | 步骤（`note` 为可选易错点） |
| `reagents` | `{ name, concentration? }[]` | 所需试剂 |
| `instruments` | `string[]` | 所需仪器 |
| `safetyTips` | `string[]` | 安全提示 |
| `expectedResults` | string | 预期结果 |
| `relatedExperiments` | `{ slug, name }[]` | 关联实验 |
| `prerequisites` | `string[]` | 前置实验 slug 列表（学习本实验前应先完成） |
| `checklist` | `{ reagents, consumables, equipment, safety }` | 实验前检查清单（四类均为 `string[]`） |
| `troubleshooting` | `{ phenomenon, causes[], solutions[] }[]`（可选） | 常见问题排查，无则详情页不显示该模块 |
| `resultAnalysis` | `{ normal: { example, interpretation }, abnormal: { phenomenon, cause }[] }`（可选） | 实验后结果分析（正常 vs 异常），无则详情页不显示该模块 |

## 新增一个实验

1. 在 `data/experiments/` 下新建一个 JSON 文件（文件名建议与 `slug` 一致），按上表填写字段。
2. 无需改动任何代码，保存后刷新即可在首页看到新卡片，详情页路由自动生成，学习路径页和依赖图也会自动纳入。

示例：新增 `data/experiments/elisa.json`，其中 `slug` 填 `"elisa"`，则详情页地址为 `/experiments/elisa/`。

## 本期已完成

- 项目骨架与目录结构。
- 实验数据模型与 21 个实验（分子 7 个、蛋白 5 个、细胞 5 个、综合 4 个），覆盖分子/细胞/蛋白/综合四个方向与入门/中等/进阶三个难度。
- 首页：实验卡片列表，支持按方向、难度筛选 + 标签快捷筛选 + 关键词搜索（Fuse 模糊搜索 + 拼音首字母，客户端过滤）。
- 详情页路由 `/experiments/[slug]`，渲染基础字段。
- 实验前检查清单（F-04）：详情页复选框清单，勾选状态保存在浏览器 localStorage，支持导出/打印（`window.print()`）。
- 常见问题排查（F-05）：详情页折叠面板，按「现象 → 原因 → 解决」层级展示（12 个新增实验及 PCR、琼脂糖凝胶电泳已内置排查数据）。
- 前置依赖与学习路径（F-03）：详情页「前置知识/技能」模块 + `/learning-path` 学习路径页（按难度由易到难的时间轴，Tab 切换视图）。
- 实验依赖图（F-08）：`/learning-path` 页第二个 Tab，用 Mermaid 根据 `prerequisites` 自动生成节点依赖关系图（纯客户端渲染，支持拖拽缩放、节点跳转）。
- 实验结果分析（F-07）：详情页「结果分析」模块，清晰对比正常结果与异常结果（全部 21 个实验已内置演示数据）。
- 工具箱：PCR 体系计算器（含预混液）、离心 RCF/RPM 换算、核酸稀释计算器。
- 我的进度：学习状态看板（已做过 / 计划做 / 遇到困难），数据存 localStorage。
- 科研技能树：依赖图节点按学习状态着色（金色已做过 / 蓝色计划做 / 红色遇到困难 / 暗灰未标记）+ 状态图例。

## 未实现（后续迭代，对应 PRD）

- 用户学习记录、教师后台等
