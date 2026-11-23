// 实验数据模型：与 data/experiments/*.json 一一对应，新增实验只需往该目录加 JSON。

export type Direction = '分子' | '细胞' | '蛋白' | '综合' | '发酵';
export type Difficulty = '入门' | '中等' | '进阶';

export interface ExperimentStep {
  title: string;
  description: string;
  note?: string;
}

export interface Reagent {
  name: string;
  concentration?: string;
}

export interface RelatedExperiment {
  slug: string;
  name: string;
}

export interface ExperimentChecklist {
  reagents: string[];
  consumables: string[];
  equipment: string[];
  safety: string[];
}

export interface TroubleshootingItem {
  phenomenon: string;
  causes: string[];
  solutions: string[];
}

export interface ResultAnalysisNormal {
  example: string;
  interpretation: string;
}

export interface ResultAnalysisAbnormal {
  phenomenon: string;
  cause: string;
}

export interface ResultAnalysis {
  normal: ResultAnalysisNormal;
  abnormal: ResultAnalysisAbnormal[];
}

export interface Experiment {
  slug: string;
  name: string;
  direction: Direction;
  difficulty: Difficulty;
  tags: string[];
  // 英文名 / 缩写 / 拼音，供首页容错搜索
  search_keywords?: string[];
  estimatedTime: string;
  purpose: string;
  principle: string;
  steps: ExperimentStep[];
  reagents: Reagent[];
  instruments: string[];
  safetyTips: string[];
  expectedResults: string;
  // 缺省则详情页不渲染「结果分析」模块
  resultAnalysis?: ResultAnalysis;
  relatedExperiments: RelatedExperiment[];
  prerequisites: string[];
  checklist: ExperimentChecklist;
  // 缺省则详情页不渲染「常见问题排查」模块
  troubleshooting?: TroubleshootingItem[];
}

export interface QuizQuestion {
  type: 'single';
  category: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

// 掌握度记录：localStorage 键 `exp-mastery`，结构 { [slug]: MasteryRecord }
export interface MasteryRecord {
  mastery: number;
  lastReviewAt: number;
}

export type MasteryLevel = 'mastered' | 'reviewing' | 'due' | 'unlearned';
