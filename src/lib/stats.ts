import { format, subDays, startOfMonth, differenceInCalendarDays, parseISO } from "date-fns";

export interface TrainingRecord {
  id: string;
  date: string;
  category: string;
  totalProblems: number;
  correctProblems: number;
  timeMinutes: number;
  notes: string | null;
}

/** 计算连续刷题天数（从今天往回数） */
export function getStreakDays(records: TrainingRecord[]): number {
  if (records.length === 0) return 0;

  const uniqueDates = Array.from(
    new Set(records.map((r) => format(parseISO(r.date), "yyyy-MM-dd")))
  ).sort().reverse();

  const today = format(new Date(), "yyyy-MM-dd");
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

  // 必须从今天或昨天开始才算连续
  if (uniqueDates[0] !== today && uniqueDates[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const diff = differenceInCalendarDays(
      parseISO(uniqueDates[i - 1]),
      parseISO(uniqueDates[i])
    );
    if (diff === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

/** 本月刷题数 */
export function getMonthlyProblems(records: TrainingRecord[]): number {
  const monthStart = startOfMonth(new Date());
  return records
    .filter((r) => new Date(r.date) >= monthStart)
    .reduce((sum, r) => sum + r.totalProblems, 0);
}

/** 分类统计 */
export interface CategoryStat {
  category: string;
  totalProblems: number;
  correctProblems: number;
  accuracy: number;
  totalTime: number;
  count: number;
}

export function getCategoryStats(records: TrainingRecord[]): CategoryStat[] {
  const map = new Map<
    string,
    { totalProblems: number; correctProblems: number; totalTime: number; count: number }
  >();

  for (const r of records) {
    const existing = map.get(r.category) || {
      totalProblems: 0,
      correctProblems: 0,
      totalTime: 0,
      count: 0,
    };
    existing.totalProblems += r.totalProblems;
    existing.correctProblems += r.correctProblems;
    existing.totalTime += r.timeMinutes;
    existing.count += 1;
    map.set(r.category, existing);
  }

  return Array.from(map.entries())
    .map(([category, data]) => ({
      category,
      ...data,
      accuracy: data.totalProblems > 0 ? (data.correctProblems / data.totalProblems) * 100 : 0,
    }))
    .sort((a, b) => b.accuracy - a.accuracy);
}

/** 最佳/最差科目 */
export function getBestCategory(stats: CategoryStat[]): CategoryStat | null {
  const filtered = stats.filter((s) => s.count >= 1);
  return filtered.length > 0 ? filtered[0] : null;
}

export function getWorstCategory(stats: CategoryStat[]): CategoryStat | null {
  const filtered = stats.filter((s) => s.count >= 1);
  return filtered.length > 0 ? filtered[filtered.length - 1] : null;
}
