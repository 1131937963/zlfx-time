"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Clock, Target, Zap, Flame, CalendarDays, Trophy, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsCardsProps {
  totalProblems: number;
  totalMinutes: number;
  overallAccuracy: number;
  avgTimePerProblem: number;
  streakDays?: number;
  monthlyProblems?: number;
  bestCategory?: { category: string; accuracy: number } | null;
  worstCategory?: { category: string; accuracy: number } | null;
}

export default function StatsCards({
  totalProblems,
  totalMinutes,
  overallAccuracy,
  avgTimePerProblem,
  streakDays,
  monthlyProblems,
  bestCategory,
  worstCategory,
}: StatsCardsProps) {
  const stats = [
    {
      title: "总刷题数",
      value: totalProblems,
      suffix: "题",
      icon: BookOpen,
      color: "text-blue-500",
    },
    {
      title: "总耗时",
      value: totalMinutes,
      suffix: "分钟",
      icon: Clock,
      color: "text-green-500",
    },
    {
      title: "整体正确率",
      value: overallAccuracy.toFixed(1),
      suffix: "%",
      icon: Target,
      color: "text-orange-500",
    },
    {
      title: "平均每题耗时",
      value: avgTimePerProblem.toFixed(1),
      suffix: "分钟",
      icon: Zap,
      color: "text-purple-500",
    },
    ...(streakDays !== undefined
      ? [
          {
            title: "连续刷题",
            value: streakDays,
            suffix: "天",
            icon: Flame,
            color: "text-red-500",
          },
        ]
      : []),
    ...(monthlyProblems !== undefined
      ? [
          {
            title: "本月刷题",
            value: monthlyProblems,
            suffix: "题",
            icon: CalendarDays,
            color: "text-cyan-500",
          },
        ]
      : []),
    ...(bestCategory
      ? [
          {
            title: "最佳科目",
            value: bestCategory.category,
            suffix: `${bestCategory.accuracy.toFixed(1)}%`,
            icon: Trophy,
            color: "text-yellow-500",
          },
        ]
      : []),
    ...(worstCategory
      ? [
          {
            title: "薄弱科目",
            value: worstCategory.category,
            suffix: `${worstCategory.accuracy.toFixed(1)}%`,
            icon: AlertTriangle,
            color: "text-rose-500",
          },
        ]
      : []),
  ];

  // 数值型卡片（题数/耗时等）和文本型卡片（分类名）分开渲染
  // 文本型卡片（最佳/薄弱科目）在移动端独占一行，避免 4 字分类名压变形
  const numericStats = stats.filter(
    (s) => typeof s.value === "number" || !isNaN(Number(s.value))
  );
  const textStats = stats.filter(
    (s) => typeof s.value === "string" && isNaN(Number(s.value))
  );

  return (
    <div className="space-y-3 md:space-y-4">
      {/* 数值型卡片：移动端 2 列，桌面端 4 列 */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {numericStats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 md:pb-2 p-3 md:p-6">
              <CardTitle className="text-xs md:text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={cn("h-3.5 w-3.5 md:h-4 md:w-4", stat.color)} />
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0">
              <div className="text-xl md:text-2xl font-bold">
                {stat.value}
                <span className="text-[10px] md:text-sm font-normal text-muted-foreground ml-1">
                  {stat.suffix}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 文本型卡片：移动端 1 列（独占一行），桌面端 2 列 */}
      {textStats.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
          {textStats.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 md:pb-2 p-3 md:p-6">
                <CardTitle className="text-xs md:text-sm font-medium">{stat.title}</CardTitle>
                <stat.icon className={cn("h-3.5 w-3.5 md:h-4 md:w-4", stat.color)} />
              </CardHeader>
              <CardContent className="p-3 md:p-6 pt-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-lg md:text-2xl font-bold">{stat.value}</span>
                  <span className="text-[10px] md:text-sm font-normal text-muted-foreground">
                    {stat.suffix}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
