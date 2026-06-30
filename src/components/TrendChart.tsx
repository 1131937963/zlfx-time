"use client";

import { useState, useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ThemeProvider";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface DatasetConfig {
  label: string;
  data: number[];
  borderColor: string;
  backgroundColor: string;
  hidden?: boolean;
}

interface TrendChartProps {
  title: string;
  labels: string[];
  datasets: DatasetConfig[];
  yAxisLabel: string;
  timeRange: number | "all";
  onTimeRangeChange: (range: number | "all") => void;
}

/** 在运行时读取 CSS 变量，确保跟随当前主题 */
function useCssVar(name: string, fallback = "#888"): string {
  const { resolvedTheme } = useTheme();
  const key = `${resolvedTheme}-${name}`;
  return useMemo(() => {
    if (typeof document === "undefined") return fallback;
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val ? `hsl(${val})` : fallback;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fallback, name]);
}

export default function TrendChart({
  title,
  labels,
  datasets,
  yAxisLabel,
  timeRange,
  onTimeRangeChange,
}: TrendChartProps) {
  const { resolvedTheme } = useTheme();
  const [hiddenCategories, setHiddenCategories] = useState<Set<string>>(new Set());

  // 动态读取主题 CSS 变量
  const borderColor = useCssVar("--border");
  const mutedForeground = useCssVar("--muted-foreground");
  const foreground = useCssVar("--foreground");

  const toggleCategory = (cat: string) => {
    setHiddenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const allHidden = datasets.length > 0 && datasets.every((ds) => hiddenCategories.has(ds.label));

  const chartData = {
    labels,
    datasets: datasets.map((ds) => ({
      ...ds,
      fill: false,
      tension: 0.35,
      pointRadius: 3,
      pointHoverRadius: 6,
      borderWidth: hiddenCategories.has(ds.label) ? 0 : 2.5,
      pointBackgroundColor: ds.borderColor,
      pointBorderColor: hiddenCategories.has(ds.label) ? "transparent" : ds.borderColor,
      hidden: hiddenCategories.has(ds.label),
    })),
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        mode: "index" as const,
        intersect: false,
        backgroundColor: foreground,
        titleColor: borderColor,
        bodyColor: borderColor,
        borderColor: borderColor,
        borderWidth: 1,
        padding: 8,
        boxPadding: 4,
        usePointStyle: true,
        // tooltip 标题显示完整日期（含年份），避免跨年时只看到 MM/dd 分不清
        callbacks: {
          title: (items: { label: string }[]) => {
            const label = items?.[0]?.label ?? "";
            // labels 形如 "06/29"，补当前年份；若已含年份直接返回
            if (/^\d{4}-/.test(label)) return label;
            const year = new Date().getFullYear();
            return `${year}-${label}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { color: borderColor },
        ticks: {
          color: mutedForeground,
          maxRotation: 45,
          maxTicksLimit: 15,
        },
      },
      y: {
        grid: { color: borderColor },
        ticks: { color: mutedForeground },
        title: {
          display: true,
          text: yAxisLabel,
          color: mutedForeground,
        },
        beginAtZero: true,
      },
    },
    interaction: {
      mode: "nearest" as const,
      axis: "x" as const,
      intersect: false,
    },
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm md:text-base">{title}</CardTitle>
          <div className="flex gap-1 flex-shrink-0">
            {[
              { value: 7, label: "7天" },
              { value: 30, label: "30天" },
              { value: 90, label: "90天" },
              { value: "all", label: "全部" },
            ].map((range) => (
              <Button
                key={range.value}
                variant={timeRange === range.value ? "default" : "outline"}
                size="sm"
                onClick={() => onTimeRangeChange(range.value as number | "all")}
                className="h-6 md:h-7 px-1.5 md:px-2 text-[10px] md:text-xs"
              >
                {range.label}
              </Button>
            ))}
          </div>
        </div>

        {/* 分类筛选按钮 */}
        {datasets.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {datasets.map((ds) => {
              const isHidden = hiddenCategories.has(ds.label);
              return (
                <button
                  key={ds.label}
                  type="button"
                  onClick={() => toggleCategory(ds.label)}
                  className={`
                    inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium
                    transition-all duration-150 border
                    ${isHidden
                      ? "border-muted bg-muted/30 text-muted-foreground/50 line-through"
                      : "border-transparent text-foreground shadow-sm"
                    }
                  `}
                  style={
                    isHidden
                      ? {}
                      : {
                          backgroundColor: ds.borderColor.replace("rgb", "rgba").replace(")", ", 0.18)"),
                          borderColor: ds.borderColor.replace("rgb", "rgba").replace(")", ", 0.4)"),
                        }
                  }
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: isHidden ? mutedForeground : ds.borderColor }}
                  />
                  {ds.label}
                </button>
              );
            })}
            {hiddenCategories.size > 0 && (
              <button
                type="button"
                onClick={() => setHiddenCategories(new Set())}
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
              >
                重置
              </button>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="h-[260px] sm:h-[300px] md:h-[350px]">
          {!allHidden && labels.length > 0 && datasets.some((ds) => ds.data.length > 0) ? (
            <Line key={resolvedTheme} data={chartData} options={options} />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              {allHidden ? "所有分类已被隐藏，点击上方分类名称重新显示" : "暂无数据"}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
