# 生物制药实验流程导航

> 面向生物制药方向学生的实验流程导航站：**55 个实验协议 · 440 道自测题 · 4 条专题路径 · 5 个科研计算器**。
> 内容与代码完全分离——新增一个实验只需往 `data/experiments/` 加一份 JSON，首页卡片、详情页路由、学习阶段、依赖图、搜索索引全部自动更新。

**在线访问 → <https://bioexperiment.pages.dev>**

主体为 Astro 静态站点；学习进度与掌握度全部存在浏览器本地（无登录、不采集个人信息）；仅意见反馈功能经 Cloudflare Pages Functions 写入 D1 数据库，留言仅管理员可见。

## 功能一览

| 模块 | 路径 | 说明 |
| --- | --- | --- |
| 实验库 | `/`、`/experiments/[slug]` | 55 个实验，按方向与难度筛选；Fuse.js 容错搜索，支持中文名、英文名、缩写与拼音 |
| 学习路径 | `/learning-path` | 由 `prerequisites` 自动计算依赖深度并划分阶段，无需手工维护阶段表；Mermaid 依赖图 + Panzoom 拖拽缩放 |
| 专题路径 | `/topics`、`/topics/[slug]` | 项目主线：米曲霉抗菌肽表达与活性验证（首页首推，4 阶段 / 9 实验）、米曲霉形态工程与柚皮苷转化（5 / 16）、重组蛋白（5 / 19）、细胞培养（5 / 15） |
| 自测与掌握度 | 实验详情页内 | 每个实验配 8 道单选题（共 440 题，含解析）；掌握度按遗忘曲线 `e^(-t/τ)` 衰减（τ = 30 天，低于 60 进入「待复习」） |
| 进度看板 | `/progress` | 实验状态 + 掌握度统计，四个统计方块可跳转对应详情列表 |
| 科研工具箱 | `/tools` | 纯前端计算器：PCR 体系（含预混液）、离心 RPM/RCF 换算、核酸稀释、细胞计数与活力、核酸质量/摩尔换算 |
| 意见反馈 | `/feedback`、`/admin` | Pages Functions + D1；管理接口 Bearer 鉴权 |

## 内容规模

| 维度 | 数量 |
| --- | --- |
| 实验协议 | 55（分子 15 · 发酵 12 · 蛋白 10 · 综合 10 · 细胞 8） |
| 难度分布 | 入门 18 · 中等 25 · 进阶 12 |
| 自测题 | 440（55 个实验 × 8 题，每题带解析） |
| 专题路径 | 4 条，共 19 个阶段 / 59 个实验节点 |
| 单实验字段 | 19 个（见下表） |

## 单个实验包含什么

一份 `data/experiments/<slug>.json` 即一个完整协议，字段定义见 [`src/lib/types.ts`](src/lib/types.ts)。

| 字段 | 内容 |
| --- | --- |
| `slug` / `name` | 路由标识与实验名称 |
| `direction` | 方向：分子 / 细胞 / 蛋白 / 发酵 / 综合 |
| `difficulty` | 难度：入门 / 中等 / 进阶 |
| `estimatedTime` | 预计耗时（区分操作时间与培养/等待时间） |
| `purpose` / `principle` | 实验目的与原理 |
| `steps` | 分步操作，每步含标题、描述与关键提示 |
| `reagents` | 试剂清单（含浓度） |
| `instruments` | 仪器清单 |
| `safetyTips` | 安全提示 |
| `checklist` | 开工前核查表：试剂 / 耗材 / 设备 / 安全 四类 |
| `expectedResults` | 预期结果 |
| `resultAnalysis`（可选） | 结果解读：正常结果示例 + 异常现象与原因 |
| `troubleshooting`（可选） | 常见问题排查：现象 → 可能原因 → 解决办法 |
| `prerequisites` | 前置实验 slug，驱动学习路径阶段划分与依赖图 |
| `relatedExperiments` | 相关实验 |
| `tags` / `search_keywords` | 标签与搜索关键词（英文名、缩写、拼音） |

## 技术栈

| 层 | 选型 |
| --- | --- |
| 框架 | Astro 7 + TypeScript（静态输出） |
| 交互 | Fuse.js（搜索）· Mermaid（依赖图）· Panzoom（拖拽缩放） |
| 状态 | localStorage（`exp-statuses` 实验状态、`exp-mastery` 掌握度、各实验核查表），无后端依赖 |
| 后端 | Cloudflare Pages Functions + D1（仅反馈留言） |
| 部署 | Cloudflare Pages |

## 目录结构

```
data/
  experiments/      52 份实验 JSON（内容唯一来源）
  topics/           专题路径定义
  quizzes.json      自测题库
src/
  pages/            路由：首页 / 学习路径 / 专题 / 进度 / 工具箱 / 反馈 / 管理
  components/       实验卡片等组件
  lib/              数据加载、类型定义、间隔重复算法
  styles/           全局样式
functions/
  api/feedback.ts   留言读写接口
  schema.sql        D1 表结构
scripts/            构建与本地调试脚本
docs/               部署说明、扩展规划、项目清单
```

## 本地运行

```bash
npm install
npm run dev        # 开发预览 http://localhost:4321
npm run build      # 构建到 dist/
npm run preview    # 本地预览构建产物
```

需要 Node ≥ 22。

## 部署到 Cloudflare Pages

| 配置项 | 值 |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| 环境变量 | `NODE_VERSION` = `22` |

- **连接 Git 仓库（推荐）**：推送到 GitHub → Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git → 按上表配置。
- **拖拽上传**：本地 `npm run build` 后，把 `dist/` 文件夹拖入 Pages 的 Upload assets 即可。
- **反馈功能**需额外绑定 D1 并配置 `ADMIN_PASSWORD`，步骤见 [`docs/反馈功能部署说明.md`](docs/反馈功能部署说明.md)。

## 新增实验

1. 在 `data/experiments/` 新建 JSON，文件名与 `slug` 一致。
2. 填好字段即可，无需改任何代码——首页卡片、详情页路由、学习路径阶段、依赖图自动更新。
3. 如需自测题，在 `data/quizzes.json` 中按 `slug` 追加题目。

## 设计取舍与已知局限

- **内容与代码分离**：所有派生结构（学习阶段、依赖图、搜索索引）都由数据推导，不手工维护，避免内容与导航不同步。
- **不设账号体系**：进度存在浏览器本地，代价是换设备或清缓存会丢进度；换取零运维、零隐私采集。
- **静态优先**：只有反馈功能走服务端，站点整体可静态托管。
- **反馈接口的安全约定**：管理密码仅从环境变量读取，未配置时一律拒绝（fail closed）；不接受 `?pw=` 查询参数（会进入访问日志与 Referer）；密码比较采用定长比较，避免时序侧信道。
- **内容定位**：实验内容用于学习与流程参考，未经同行评审；正式实验请以实验室 SOP 与试剂说明书为准，工具箱计算结果需自行核对。

## 版权与许可

© 2026 杨宝琛，保留所有权利。

- **代码**（`src/`、`astro.config.mjs` 及构建脚本）：[MIT License](LICENSE)，允许学习借鉴与二次开发，但须保留本版权声明。
- **实验内容与数据**（`data/experiments/` 中的步骤、试剂配方、原理说明等文字内容）：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)（署名-非商业使用 4.0 国际），转载或引用须注明来源与作者，且不得用于商业用途。
