# 生物制药实验流程导航

面向生物制药方向学生的实验流程导航网站。Astro + TypeScript 纯静态站点，无后端、无数据库、无登录。

包含：实验详情页、前置依赖与学习路径、实验依赖图、检查清单、结果分析、常见问题排查、工具箱计算器、学习进度看板。

## 本地运行

```bash
npm install
npm run dev        # 开发预览 http://localhost:4321
npm run build      # 构建到 dist/
npm run preview    # 本地预览构建产物
```

## 部署到 Cloudflare Pages

| 配置项 | 值 |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| 环境变量 | `NODE_VERSION` = `22` |

- **连接 Git 仓库（推荐）**：推送到 GitHub → Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git → 按上表配置。
- **拖拽上传**：本地 `npm run build` 后，把 `dist/` 文件夹拖入 Pages 的 Upload assets 即可。

## 新增实验

1. 在 `data/experiments/` 新建一个 JSON 文件（文件名建议与 `slug` 一致）。
2. 填写字段即可，无需改任何代码——首页卡片、详情页路由、学习路径、依赖图会自动更新。

字段完整定义见 [`src/lib/types.ts`](src/lib/types.ts)。核心字段：`slug`、`name`、`direction`（分子/细胞/蛋白/综合）、`difficulty`（入门/中等/进阶）、`estimatedTime`、`purpose`、`principle`、`steps`、`reagents`、`instruments`、`safetyTips`、`expectedResults`、`prerequisites`、`tags`、`checklist`。

## 技术栈

Astro · TypeScript · Fuse.js（搜索）· Mermaid（依赖图）· Panzoom（拖拽缩放）