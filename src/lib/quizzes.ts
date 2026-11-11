import type { QuizQuestion } from './types';

// 题库集中在 data/quizzes.json，结构 { [slug]: QuizQuestion[] }。
type QuizBank = Record<string, QuizQuestion[]>;

import quizData from '../../data/quizzes.json';

const quizBank: QuizBank = quizData;

export function getQuizBySlug(slug: string): QuizQuestion[] {
  return quizBank[slug] ?? [];
}

export function hasQuiz(slug: string): boolean {
  return getQuizBySlug(slug).length > 0;
}
