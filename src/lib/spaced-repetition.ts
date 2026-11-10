import type { MasteryRecord, MasteryLevel } from './types';

/**
 * 间隔重复 / 掌握度算法（简化版，思路同 Anki / SuperMemo）：
 * - 每次自测后写入「峰值掌握度 mastery」和「最近复习时间 lastReviewAt」。
 * - 掌握度随时间按遗忘曲线指数衰减：mastery × e^(−t / DECAY_TAU)。
 * - 当前掌握度衰减到 DUE_THRESHOLD 以下即进入「待复习」。
 */

/** 遗忘时间常数（天）：约 30 天后掌握度衰减到原来的 ~37% */
export const DECAY_TAU = 30;

/** 待复习阈值：当前掌握度低于此值 → 建议复习 */
export const DUE_THRESHOLD = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

/** 当前掌握度（含时间衰减），0–100 */
export function currentMastery(rec: MasteryRecord, now = Date.now()): number {
  const days = (now - rec.lastReviewAt) / DAY_MS;
  return Math.max(0, rec.mastery * Math.exp(-days / DECAY_TAU));
}

/** 距下次需复习还剩多少天（<=0 表示已到期、该复习了） */
export function daysUntilDue(rec: MasteryRecord, now = Date.now()): number {
  const cur = currentMastery(rec, now);
  if (cur <= DUE_THRESHOLD) return 0;
  // 解方程 mastery × e^(−t/τ) = 60 → t = −τ × ln(60 / mastery)
  const tDue = -DECAY_TAU * Math.log(DUE_THRESHOLD / rec.mastery);
  const days = (now - rec.lastReviewAt) / DAY_MS;
  return Math.max(0, tDue - days);
}

/** 根据一次自测的正确率更新掌握度（首次 vs 后续复习） */
export function updateMastery(
  rec: MasteryRecord | undefined,
  correctRate: number,
  now = Date.now(),
): MasteryRecord {
  let mastery: number;
  if (!rec || rec.mastery === 0) {
    // 首次自测：掌握度 = 正确率 × 100
    mastery = Math.round(correctRate * 100);
  } else {
    // 后续复习：围绕 60% 正确率做增量调整（答得好升、答得差降）
    mastery = clamp(Math.round(rec.mastery + (correctRate - 0.6) * 40), 0, 100);
  }
  return { mastery, lastReviewAt: now };
}

/** 掌握度等级：用于 UI 配色 / 文案 */
export function masteryLevel(cur: number, hasRecord: boolean): MasteryLevel {
  if (!hasRecord) return 'unlearned';
  if (cur >= 80) return 'mastered';
  if (cur >= DUE_THRESHOLD) return 'reviewing';
  return 'due';
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
