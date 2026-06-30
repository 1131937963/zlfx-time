"use client";

"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import StatsCards from "@/components/StatsCards";
import CategoryRanking from "@/components/CategoryRanking";
import TrainingRecordForm from "@/components/TrainingRecordForm";
import TodayGoalCard from "@/components/TodayGoalCard";
import GoalAlertBanner from "@/components/GoalAlertBanner";
import { useToast } from "@/components/Toast";
import { Plus, Loader2 } from "lucide-react";
import { format, subDays, parseISO } from "date-fns";
import {
  getStreakDays,
  getMonthlyProblems,
  getCategoryStats,
  getBestCategory,
  getWorstCategory,
} from "@/lib/stats";
import type { TrainingRecord } from "@/lib/stats";
import { CATEGORY_CHART_COLORS } from "@/lib/constants";

const TrendChart = dynamic(() => import("@/components/TrendChart"), { ssr: false });
const CommunityRanking = dynamic(() => import("@/components/CommunityRanking"), { ssr: false });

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

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [records, setRecords] = useState<TrainingRecord[]>([]);
  const [goalStats, setGoalStats] = useState<GoalStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [accuracyTimeRange, setAccuracyTimeRange] = useState<number | "all">(30);
  const [timePerProblemTimeRange, setTimePerProblemTimeRange] = useState<number | "all">(30);
  const prevTodayCompleted = useRef<boolean | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  const fetchRecords = useCallback(async () => {
    try {
      const res = await fetch("/api/records");
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
      }
    } catch (error) {
      console.error("获取记录失败:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchGoalStats = useCallback(async () => {
    try {
      const res = await fetch("/api/goal/stats");
      if (res.ok) {
        const data: GoalStats = await res.json();
        setGoalStats(data);
        // 检测是否刚达成目标
        if (prevTodayCompleted.current === false && data.today.completed) {
          toast.goalAchieved(data.streakDays);
        }
        prevTodayCompleted.current = data.today.completed;
      }
    } catch (error) {
      console.error("获取目标统计失败:", error);
    }
  }, [toast]);

  useEffect(() => {
    if (session) {
      fetchRecords();
      fetchGoalStats();
    }
  }, [session, fetchRecords, fetchGoalStats]);

  const handleCreateRecord = async (formData: {
    date: string;
    category: string;
    totalProblems: string;
    correctProblems: string;
    timeMinutes: string;
    notes: string;
  }) => {
    const res = await fetch("/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "创建失败");
    }

    await fetchRecords();
    await fetchGoalStats();
  };

  // 基础统计（最近30天）+ 各类指标，依赖 records 变化才重算
  const dashboardStats = useMemo(() => {
    const thirtyDaysAgo = subDays(new Date(), 30);
    const recentRecords = records.filter(
      (r) => new Date(r.date) >= thirtyDaysAgo
    );

    const totalProblems = recentRecords.reduce((s, r) => s + r.totalProblems, 0);
    const totalCorrect = recentRecords.reduce((s, r) => s + r.correctProblems, 0);
    const totalMinutes = recentRecords.reduce((s, r) => s + r.timeMinutes, 0);
    const overallAccuracy = totalProblems > 0 ? (totalCorrect / totalProblems) * 100 : 0;
    const avgTimePerProblem = totalProblems > 0 ? totalMinutes / totalProblems : 0;

    const streakDays = getStreakDays(records);
    const monthlyProblems = getMonthlyProblems(records);
    const categoryStats = getCategoryStats(records);
    const bestCategory = getBestCategory(categoryStats);
    const worstCategory = getWorstCategory(categoryStats);

    return {
      totalProblems,
      totalMinutes,
      overallAccuracy,
      avgTimePerProblem,
      streakDays,
      monthlyProblems,
      categoryStats,
      bestCategory,
      worstCategory,
    };
  }, [records]);

  const {
    totalProblems,
    totalMinutes,
    overallAccuracy,
    avgTimePerProblem,
    streakDays,
    monthlyProblems,
    categoryStats,
    bestCategory,
    worstCategory,
  } = dashboardStats;

  // 图表数据（函数提前定义在 useMemo 之前，避免 TDZ 错误）
  const getChartData = (timeRange: number | "all", isAccuracy: boolean) => {
    const filteredRecords =
      timeRange === "all"
        ? [...records]
        : records.filter(
            (r) => new Date(r.date) >= subDays(new Date(), timeRange)
          );

    const categories = Array.from(new Set(filteredRecords.map((r) => r.category)));
    const dateSet = new Set<string>();
    const byCategory: Record<
      string,
      Record<string, { totalProblems: number; correctProblems: number; timeMinutes: number }>
    > = {};

    for (const record of filteredRecords) {
      const dateStr = format(parseISO(record.date), "MM/dd");
      dateSet.add(dateStr);
      if (!byCategory[record.category]) byCategory[record.category] = {};
      if (!byCategory[record.category][dateStr]) {
        byCategory[record.category][dateStr] = { totalProblems: 0, correctProblems: 0, timeMinutes: 0 };
      }
      byCategory[record.category][dateStr].totalProblems += record.totalProblems;
      byCategory[record.category][dateStr].correctProblems += record.correctProblems;
      byCategory[record.category][dateStr].timeMinutes += record.timeMinutes;
    }

    const sortedDates = Array.from(dateSet).sort();
    const labels = sortedDates;

    const datasets = categories.map((cat) => {
      const color = CATEGORY_CHART_COLORS[cat] || CATEGORY_CHART_COLORS["其他"];
      const data = sortedDates.map((date) => {
        const dayData = byCategory[cat]?.[date];
        if (!dayData || dayData.totalProblems === 0) return NaN;
        return isAccuracy
          ? (dayData.correctProblems / dayData.totalProblems) * 100
          : dayData.timeMinutes / dayData.totalProblems;
      });
      return {
        label: cat,
        data,
        borderColor: color.border,
        backgroundColor: color.fill,
      };
    });

    return { labels, datasets };
  };

  // 图表数据：依赖 records + 时间范围；同一输入只算一次
  const accuracyChartData = useMemo(
    () => getChartData(accuracyTimeRange, true),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [records, accuracyTimeRange]
  );
  const timeChartData = useMemo(
    () => getChartData(timePerProblemTimeRange, false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [records, timePerProblemTimeRange]
  );

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-3.5rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="container mx-auto px-4 py-6 md:py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">仪表盘</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            最近30天的训练数据概览
          </p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2 w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          新增记录
        </Button>
      </div>

      {/* 断签预警横幅 */}
      {goalStats && goalStats.alert.level !== "none" && (
        <div className="mb-4">
          <GoalAlertBanner
            alert={goalStats.alert}
            streakDays={goalStats.streakDays}
            onAddRecord={() => setShowForm(true)}
          />
        </div>
      )}

      {/* 今日打卡卡 + 统计卡 */}
      {goalStats && (
        <div className="grid gap-4 md:gap-6 md:grid-cols-2 mb-6">
          <TodayGoalCard
            stats={goalStats}
            onAddRecord={() => setShowForm(true)}
          />
          <StatsCards
            totalProblems={totalProblems}
            totalMinutes={totalMinutes}
            overallAccuracy={overallAccuracy}
            avgTimePerProblem={avgTimePerProblem}
            streakDays={streakDays}
            monthlyProblems={monthlyProblems}
            bestCategory={bestCategory ? { category: bestCategory.category, accuracy: bestCategory.accuracy } : null}
            worstCategory={worstCategory ? { category: worstCategory.category, accuracy: worstCategory.accuracy } : null}
          />
        </div>
      )}

      {/* 分类与社区排名 */}
      <div className="grid gap-6 mt-6 md:mt-8 lg:grid-cols-2">
        <CategoryRanking stats={categoryStats} />
        <CommunityRanking />
      </div>

      {/* 趋势图 */}
      <div className="grid gap-6 mt-6 md:mt-8 lg:grid-cols-2">
        <TrendChart
          title="正确率趋势"
          labels={accuracyChartData.labels}
          datasets={accuracyChartData.datasets}
          yAxisLabel="正确率 (%)"
          timeRange={accuracyTimeRange}
          onTimeRangeChange={setAccuracyTimeRange}
        />
        <TrendChart
          title="平均每题耗时趋势"
          labels={timeChartData.labels}
          datasets={timeChartData.datasets}
          yAxisLabel="耗时 (分钟)"
          timeRange={timePerProblemTimeRange}
          onTimeRangeChange={setTimePerProblemTimeRange}
        />
      </div>

      <TrainingRecordForm
        open={showForm}
        onOpenChange={setShowForm}
        onSubmit={handleCreateRecord}
      />
    </div>
  );
}
