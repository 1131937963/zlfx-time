"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, CheckCircle2, TrendingUp, Settings, Flame } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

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
}

interface TodayGoalCardProps {
  stats: GoalStats;
  onAddRecord: () => void;
}

export default function TodayGoalCard({ stats, onAddRecord }: TodayGoalCardProps) {
  const { target, today, month, streakDays } = stats;
  const progress = Math.min(100, today.progress);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm md:text-base flex items-center gap-2">
            <Target className="h-4 w-4" />
            今日打卡
          </CardTitle>
          <Link
            href="/profile"
            className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1"
          >
            <Settings className="h-3 w-3" />
            调整目标
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
          {/* 进度环 */}
          <div className="relative shrink-0">
            <svg width="140" height="140" className="-rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-muted/40"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className={cn(
                  "transition-all duration-700",
                  today.completed ? "text-green-500" : "text-primary"
                )}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {today.completed ? (
                <CheckCircle2 className="h-7 w-7 text-green-500 mb-1" />
              ) : null}
              <div className="text-2xl font-bold leading-none">
                {today.problems}
                <span className="text-sm font-normal text-muted-foreground">/{target}</span>
              </div>
              <div className="text-[10px] text-muted-foreground mt-1">题</div>
            </div>
          </div>

          {/* 数据区 */}
          <div className="flex-1 w-full grid grid-cols-3 gap-2 sm:gap-3 text-center">
            <div className="p-2 rounded-lg bg-muted/40">
              <div className="text-[10px] sm:text-xs text-muted-foreground">正确率</div>
              <div className={cn(
                "text-base sm:text-lg font-bold mt-0.5",
                today.accuracy >= 80 ? "text-green-500" :
                today.accuracy >= 60 ? "text-yellow-500" : "text-red-500"
              )}>
                {today.accuracy.toFixed(0)}%
              </div>
              <div className="text-[10px] text-muted-foreground">{today.correct} 题</div>
            </div>
            <div className="p-2 rounded-lg bg-muted/40">
              <div className="text-[10px] sm:text-xs text-muted-foreground">耗时</div>
              <div className="text-base sm:text-lg font-bold mt-0.5">{today.minutes}</div>
              <div className="text-[10px] text-muted-foreground">分钟</div>
            </div>
            <div className="p-2 rounded-lg bg-muted/40">
              <div className="text-[10px] sm:text-xs text-muted-foreground flex items-center justify-center gap-0.5">
                <Flame className="h-3 w-3 text-orange-500" />
                连胜
              </div>
              <div className="text-base sm:text-lg font-bold mt-0.5 text-orange-500">
                {streakDays}
              </div>
              <div className="text-[10px] text-muted-foreground">天</div>
            </div>
          </div>
        </div>

        {/* 达标率进度条 */}
        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              本月达标率
            </span>
            <span className="font-medium">
              {month.achieved} / {month.denominator || new Date().getDate()} 天
              <span className="text-muted-foreground ml-1">
                ({month.rate.toFixed(0)}%)
              </span>
            </span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-green-500 transition-all duration-700"
              style={{ width: `${Math.min(100, month.rate)}%` }}
            />
          </div>
        </div>

        {/* 快速操作 */}
        {!today.completed && (
          <Button
            onClick={onAddRecord}
            className="w-full mt-4"
            size="sm"
          >
            <Target className="h-4 w-4 mr-1.5" />
            {today.problems > 0 ? "继续刷题" : "开始今日刷题"}
          </Button>
        )}
        {today.completed && (
          <div className="mt-4 p-2 rounded-lg bg-green-500/10 text-green-500 text-center text-sm font-medium flex items-center justify-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            今日目标已达成，太棒了！
          </div>
        )}
      </CardContent>
    </Card>
  );
}
