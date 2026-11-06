// 实验数据模型（与 data/experiments/*.json 一一对应）
// 新增实验时，只需在 data/experiments/ 下新增一个符合此结构的 JSON 文件。

/** 实验方向 */
export type Direction = '分子' | '细胞' | '蛋白' | '综合';

/** 实验难度 */
export type Difficulty = '入门' | '中等' | '进阶';

/** 单个实验步骤 */
export interface ExperimentStep {
  /** 步骤名称 */
  title: string;
  /** 步骤说明 */
  description: string;
  /** 易错点 / 关键提示（可选，供后续「步骤标注」功能使用） */
  note?: string;
}

/** 试剂条目 */
export interface Reagent {
  /** 试剂名称 */
  name: string;
  /** 浓度 / 用量（可选） */
  concentration?: string;
}

/** 关联实验引用 */
export interface RelatedExperiment {
  /** 关联实验的 slug */
  slug: string;
  /** 关联实验名称 */
  name: string;
}

/** 实验前检查清单（按类别分组的准备项） */
export interface ExperimentChecklist {
  /** 试剂（含浓度说明） */
  reagents: string[];
  /** 耗材 */
  consumables: string[];
  /** 仪器 */
  equipment: string[];
  /** 安全提示 */
  safety: string[];
}

/** 常见问题排查条目 */
export interface TroubleshootingItem {
  /** 现象 */
  phenomenon: string;
  /** 可能原因 */
  causes: string[];
  /** 解决办法 */
  solutions: string[];
}

/** 正常结果示例与解读 */
export interface ResultAnalysisNormal {
  /** 正常结果示例（现象描述） */
  example: string;
  /** 解读（该结果说明了什么） */
  interpretation: string;
}

/** 异常结果条目 */
export interface ResultAnalysisAbnormal {
  /** 异常现象 */
  phenomenon: string;
  /** 原因 */
  cause: string;
}

/** 实验后结果分析（正常 vs 异常对比） */
export interface ResultAnalysis {
  /** 正常结果示例及解读 */
  normal: ResultAnalysisNormal;
  /** 异常结果现象及原因 */
  abnormal: ResultAnalysisAbnormal[];
}

/** 一个完整实验 */
export interface Experiment {
  /** 唯一标识，用于 URL（/experiments/[slug]） */
  slug: string;
  /** 实验名称 */
  name: string;
  /** 方向：分子 / 细胞 / 蛋白 */
  direction: Direction;
  /** 难度：入门 / 中等 / 进阶 */
  difficulty: Difficulty;
  /** 标签（用于首页快捷筛选，如 基因工程 / 核酸提取 / 无菌操作） */
  tags: string[];
  /** 搜索关键词（英文名、缩写、拼音、拼音首字母等，供模糊搜索用，可选） */
  search_keywords?: string[];
  /** 预计耗时 */
  estimatedTime: string;
  /** 实验目的 */
  purpose: string;
  /** 实验原理 */
  principle: string;
  /** 实验步骤（按时间顺序） */
  steps: ExperimentStep[];
  /** 所需试剂 */
  reagents: Reagent[];
  /** 所需仪器 */
  instruments: string[];
  /** 安全提示 */
  safetyTips: string[];
  /** 预期结果 */
  expectedResults: string;
  /** 实验后结果分析（可选，无则详情页不显示该模块） */
  resultAnalysis?: ResultAnalysis;
  /** 关联实验 */
  relatedExperiments: RelatedExperiment[];
  /** 前置实验 slug（学习本实验前应先完成的实验） */
  prerequisites: string[];
  /** 实验前检查清单 */
  checklist: ExperimentChecklist;
  /** 常见问题排查（可选，无则详情页不显示该模块） */
  troubleshooting?: TroubleshootingItem[];
}
