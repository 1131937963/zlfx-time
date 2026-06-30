"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3 } from "lucide-react";
import type { CategoryStat } from "@/lib/stats";
import { CATEGORY_RANKING_COLORS } from "@/lib/constants";

interface CategoryRankingProps {
  stats: CategoryStat[];
}

const rankBadges = [
  { label: "1st", className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
  { label: "2nd", className: "bg-gray-400/20 text-gray-300 border-gray-400/30" },
  { label: "3rd", className: "bg-amber-600/20 text-amber-500 border-amber-600/30" },
];

export default function CategoryRanking({ stats }: CategoryRankingProps) {
  if (stats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm md:text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            各分类正确率排名
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground text-sm">
            暂无数据
          </div>
        </CardContent>
      </Card>
    );
  }

  const maxAccuracy = Math.max(...stats.map((s) => s.accuracy));

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm md:text-base flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          各分类正确率排名
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {stats.map((stat, index) => (
            <div key={stat.category} className="flex items-center gap-3">
              {/* 排名 */}
              <div className="w-8 text-center shrink-0">
                {index < 3 ? (
                  <Badge
                    variant="outline"
                    className={`text-[10px] px-1.5 ${rankBadges[index].className}`}
                  >
                    {rankBadges[index].label}
                  </Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">{index + 1}</span>
                )}
              </div>

              {/* 分类名 */}
              <div className="w-16 md:w-20 shrink-0">
                <div className="flex items-center gap-1.5">
                  <div
                    className={`w-2 h-2 rounded-full shrink-0 ${CATEGORY_RANKING_COLORS[stat.category] || "bg-gray-500"}`}
                  />
                  <span className="text-sm font-medium truncate">{stat.category}</span>
                </div>
              </div>

              {/* 进度条 */}
              <div className="flex-1 min-w-0">
                <div className="h-5 bg-muted rounded-full overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${CATEGORY_RANKING_COLORS[stat.category] || "bg-gray-500"}`}
                    style={{ width: `${maxAccuracy > 0 ? (stat.accuracy / maxAccuracy) * 100 : 0}%`, opacity: 0.7 }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] md:text-xs font-medium">
                    {stat.accuracy.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* 详细数据 */}
              <div className="hidden sm:block text-right shrink-0 w-24">
                <span className="text-xs text-muted-foreground">
                  {stat.correctProblems}/{stat.totalProblems} 题
                </span>
              </div>
              <div className="hidden md:block text-right shrink-0 w-16">
                <span className="text-xs text-muted-foreground">
                  {stat.count} 次
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
