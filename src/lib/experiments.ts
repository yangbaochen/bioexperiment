import type { Experiment } from './types';

/**
 * 只读加载 data/experiments/ 目录下所有实验 JSON。
 * 页面不硬编码实验内容，新增实验只需在 data/experiments/ 下新增 JSON 文件。
 */
const experimentModules = import.meta.glob('../../data/experiments/*.json', {
  eager: true,
});

/** 获取所有实验（按 slug 排序） */
export function getAllExperiments(): Experiment[] {
  return Object.values(experimentModules)
    .map((mod) => (mod as { default: Experiment }).default)
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/** 按 slug 获取单个实验 */
export function getExperimentBySlug(slug: string): Experiment | undefined {
  return getAllExperiments().find((exp) => exp.slug === slug);
}

/** 全部方向（用于筛选，当前数据集自动推导） */
export function getAllDirections(): Experiment['direction'][] {
  return Array.from(new Set(getAllExperiments().map((e) => e.direction)));
}

/** 方向 → 徽章样式类 */
export const directionBadgeClass: Record<Experiment['direction'], string> = {
  分子: 'badge-molecular',
  细胞: 'badge-cell',
  蛋白: 'badge-protein',
  综合: 'badge-synthetic',
};

/** 难度 → 徽章样式类 */
export const difficultyBadgeClass: Record<Experiment['difficulty'], string> = {
  入门: 'badge-beginner',
  中等: 'badge-intermediate',
  进阶: 'badge-advanced',
};
