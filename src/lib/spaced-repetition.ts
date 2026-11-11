import type { MasteryRecord, MasteryLevel } from './types';

// 遗忘曲线：掌握度随时间按 e^(-t/τ) 衰减，τ = 30 天。
export const DECAY_TAU = 30;
// 当前掌握度低于 60 即进入「待复习」。
export const DUE_THRESHOLD = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

export function currentMastery(rec: MasteryRecord, now = Date.now()): number {
  const days = (now - rec.lastReviewAt) / DAY_MS;
  return Math.max(0, rec.mastery * Math.exp(-days / DECAY_TAU));
}

export function daysUntilDue(rec: MasteryRecord, now = Date.now()): number {
  const cur = currentMastery(rec, now);
  if (cur <= DUE_THRESHOLD) return 0;
  const tDue = -DECAY_TAU * Math.log(DUE_THRESHOLD / rec.mastery);
  const days = (now - rec.lastReviewAt) / DAY_MS;
  return Math.max(0, tDue - days);
}

export function updateMastery(
  rec: MasteryRecord | undefined,
  correctRate: number,
  now = Date.now(),
): MasteryRecord {
  let mastery: number;
  if (!rec || rec.mastery === 0) {
    mastery = Math.round(correctRate * 100);
  } else {
    // 围绕 60% 正确率微调：答得好升、答得差降
    mastery = clamp(Math.round(rec.mastery + (correctRate - 0.6) * 40), 0, 100);
  }
  return { mastery, lastReviewAt: now };
}

export function masteryLevel(cur: number, hasRecord: boolean): MasteryLevel {
  if (!hasRecord) return 'unlearned';
  if (cur >= 80) return 'mastered';
  if (cur >= DUE_THRESHOLD) return 'reviewing';
  return 'due';
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
