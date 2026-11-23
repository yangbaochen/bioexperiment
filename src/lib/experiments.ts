import type { Experiment } from './types';

// 页面不硬编码实验内容，新增实验只需往 data/experiments/ 加 JSON。
const experimentModules = import.meta.glob('../../data/experiments/*.json', {
  eager: true,
});

export function getAllExperiments(): Experiment[] {
  return Object.values(experimentModules)
    .map((mod) => (mod as { default: Experiment }).default)
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

export function getExperimentBySlug(slug: string): Experiment | undefined {
  return getAllExperiments().find((exp) => exp.slug === slug);
}

export function getAllDirections(): Experiment['direction'][] {
  return Array.from(new Set(getAllExperiments().map((e) => e.direction)));
}

export const directionBadgeClass: Record<Experiment['direction'], string> = {
  分子: 'badge-molecular',
  细胞: 'badge-cell',
  蛋白: 'badge-protein',
  综合: 'badge-synthetic',
  发酵: 'badge-fermentation',
};

export const difficultyBadgeClass: Record<Experiment['difficulty'], string> = {
  入门: 'badge-beginner',
  中等: 'badge-intermediate',
  进阶: 'badge-advanced',
};
