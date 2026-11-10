import type { QuizQuestion } from './types';

/**
 * 自测题库：统一放在 data/quizzes.json（单一文件，便于集中维护）。
 * 结构：{ [slug]: QuizQuestion[] }，key 为实验 slug，value 为该实验的题目数组。
 *
 * 新增题目示例（往 data/quizzes.json 里对应 slug 下加一条）：
 * {
 *   "type": "single",
 *   "category": "原理",
 *   "question": "为什么琼脂糖凝胶电泳中 DNA 向正极移动？",
 *   "options": ["DNA 带正电", "DNA 带负电", "DNA 不带电", "DNA 被推着走"],
 *   "answer": 1,
 *   "explanation": "DNA 的磷酸骨架带负电荷，因此在电场中向正极迁移。"
 * }
 */
type QuizBank = Record<string, QuizQuestion[]>;

import quizData from '../../data/quizzes.json';

const quizBank: QuizBank = quizData;

/** 按 slug 获取某个实验的自测题（无题返回空数组） */
export function getQuizBySlug(slug: string): QuizQuestion[] {
  return quizBank[slug] ?? [];
}

/** 该实验是否有自测题 */
export function hasQuiz(slug: string): boolean {
  return getQuizBySlug(slug).length > 0;
}
