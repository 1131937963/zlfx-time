import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { format, startOfDay, endOfDay, startOfMonth, parseISO, differenceInCalendarDays, subDays } from "date-fns";
import { statsCache, cached, TTLCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

interface GoalStats {
  target: number;
  today: {
    problems: number;
    correct: number;
    minutes: number;
    accuracy: number;
    completed: boolean;
    progress: number;
  };
  month: {
    achieved: number;
    denominator: number;
    rate: number;
  };
  streakDays: number;
  alert: {
    level: "none" | "info" | "warning" | "danger";
    message: string;
  };
}

// 核心计算逻辑（可被缓存复用）
async function computeGoalStats(userId: string): Promise<GoalStats> {
  // 1) 目标
  let goal = await prisma.dailyGoal.findUnique({ where: { userId } });
  if (!goal) {
    goal = await prisma.dailyGoal.create({
      data: { userId, targetProblems: 30 },
    });
  }
  const target = goal.targetProblems;

  // 2) 今日刷题数
  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());
  const todayRecords = await prisma.trainingRecord.findMany({
    where: { userId, date: { gte: todayStart, lte: todayEnd } },
    select: { totalProblems: true, correctProblems: true, timeMinutes: true },
  });
  const todayProblems = todayRecords.reduce((s, r) => s + r.totalProblems, 0);
  const todayCorrect = todayRecords.reduce((s, r) => s + r.correctProblems, 0);
  const todayMinutes = todayRecords.reduce((s, r) => s + r.timeMinutes, 0);
  const todayAccuracy = todayProblems > 0 ? (todayCorrect / todayProblems) * 100 : 0;
  const todayCompleted = todayProblems >= target;

  // 3) 本月达标率
  const monthStart = startOfMonth(new Date());
  const today = new Date();
  const isCurrentMonth = today.getMonth() === monthStart.getMonth();
  const monthRecords = await prisma.trainingRecord.findMany({
    where: { userId, date: { gte: monthStart, lte: todayEnd } },
    select: { date: true, totalProblems: true },
  });
  const byDate = new Map<string, number>();
  for (const r of monthRecords) {
    const key = format(r.date, "yyyy-MM-dd");
    byDate.set(key, (byDate.get(key) || 0) + r.totalProblems);
  }
  let denominator: number;
  let achieved: number;
  if (isCurrentMonth) {
    const daysBeforeToday = differenceInCalendarDays(today, monthStart);
    denominator = daysBeforeToday;
    achieved = 0;
    for (let i = 0; i < denominator; i++) {
      const d = subDays(today, i + 1);
      const key = format(d, "yyyy-MM-dd");
      if ((byDate.get(key) || 0) >= target) achieved++;
    }
  } else {
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
    denominator = monthEnd.getDate();
    achieved = 0;
    for (let i = 0; i < denominator; i++) {
      const d = new Date(monthStart.getFullYear(), monthStart.getMonth(), i + 1);
      const key = format(d, "yyyy-MM-dd");
      if ((byDate.get(key) || 0) >= target) achieved++;
    }
  }
  const achievementRate = denominator > 0 ? (achieved / denominator) * 100 : 0;

  // 4) 连续打卡天数
  const allRecords = await prisma.trainingRecord.findMany({
    where: { userId, date: { gte: subDays(new Date(), 400) } },
    select: { date: true, totalProblems: true },
  });
  const dateTotals = new Map<string, number>();
  for (const r of allRecords) {
    const key = format(r.date, "yyyy-MM-dd");
    dateTotals.set(key, (dateTotals.get(key) || 0) + r.totalProblems);
  }
  const sortedDates = Array.from(dateTotals.keys()).sort().reverse();
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const yesterdayStr = format(subDays(new Date(), 1), "yyyy-MM-dd");
  let streakDays = 0;
  if (sortedDates[0] === todayStr || sortedDates[0] === yesterdayStr) {
    streakDays = 1;
    for (let i = 1; i < sortedDates.length; i++) {
      const diff = differenceInCalendarDays(
        parseISO(sortedDates[i - 1]),
        parseISO(sortedDates[i])
      );
      if (diff === 1 && (dateTotals.get(sortedDates[i]) || 0) >= target) {
        streakDays++;
      } else {
        break;
      }
    }
  }

  // 5) 断签预警
  const hour = new Date().getHours();
  const isLateNight = hour >= 20;
  const yesterdayHasRecord = (dateTotals.get(yesterdayStr) || 0) > 0;
  const todayHasRecord = todayProblems > 0;
  let alertLevel: "none" | "info" | "warning" | "danger" = "none";
  let alertMessage = "";
  if (todayCompleted) {
    alertLevel = "none";
  } else if (todayHasRecord) {
    alertLevel = "info";
    alertMessage = `今日已刷 ${todayProblems} 题，距离目标还差 ${target - todayProblems} 题，继续加油！`;
  } else if (streakDays > 0 && isLateNight) {
    alertLevel = "danger";
    alertMessage = `🔥 连续 ${streakDays} 天的记录即将中断！距离 0 点还有 ${24 - hour} 小时，完成今日目标保 ${streakDays + 1} 连胜。`;
  } else if (streakDays > 0) {
    alertLevel = "info";
    alertMessage = `当前已连续打卡 ${streakDays} 天，今日还没记录哦~`;
  } else if (yesterdayHasRecord) {
    alertLevel = "info";
    alertMessage = "昨天有刷题记录，今天继续记录吧~";
  }

  return {
    target,
    today: {
      problems: todayProblems,
      correct: todayCorrect,
      minutes: todayMinutes,
      accuracy: todayAccuracy,
      completed: todayCompleted,
      progress: target > 0 ? Math.min(100, (todayProblems / target) * 100) : 0,
    },
    month: { achieved, denominator, rate: achievementRate },
    streakDays,
    alert: { level: alertLevel, message: alertMessage },
  };
}

// 获取今日进度 + 本月达标率 + 连续打卡 + 断签预警（带缓存）
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    // stats 含"今日/小时"实时信息，用 60s 短 TTL；同时把"小时"维度加入 key 让不同时刻不互串
    const hourBucket = Math.floor(Date.now() / (60 * 1000)); // 1 分钟桶
    const cacheKey = `stats:${user.id}:goal:stats:${hourBucket}`;

    const goalCache = statsCache as TTLCache<GoalStats>;
    const data = await cached<GoalStats>(goalCache, cacheKey, () => computeGoalStats(user.id), 60 * 1000);
    return NextResponse.json(data);
  } catch (error) {
    console.error("获取目标统计失败:", error);
    return NextResponse.json({ error: "获取目标统计失败" }, { status: 500 });
  }
}
