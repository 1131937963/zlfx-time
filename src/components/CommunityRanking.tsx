"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Loader2, RefreshCw } from "lucide-react";

interface RankEntry {
  userId: string;
  displayName: string;
  totalProblems: number;
  accuracy: number;
  activeDays: number;
  totalMinutes: number;
}

const rankBadges = [
  { label: "🥇", className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" },
  { label: "🥈", className: "bg-gray-400/20 text-gray-300 border-gray-400/30" },
  { label: "🥉", className: "bg-amber-600/20 text-amber-500 border-amber-600/30" },
];

const POLL_INTERVAL = 30_000; // 30 秒轮询

export default function CommunityRanking() {
  const [ranking, setRanking] = useState<RankEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchRanking = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    }
    try {
      const r = await fetch("/api/ranking");
      if (r.ok) {
        const data = await r.json();
        setRanking(data);
        setLastUpdate(new Date());
      }
    } catch (err) {
      console.error("加载排行榜失败:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRanking();

    // 定时轮询
    timerRef.current = setInterval(() => {
      // 页面不可见时跳过，节省请求
      if (document.visibilityState === "visible") {
        fetchRanking(true);
      }
    }, POLL_INTERVAL);

    // 页面重新可见时立即刷新
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        fetchRanking(true);
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetchRanking]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm md:text-base flex items-center gap-2">
            <Trophy className="h-4 w-4 text-yellow-400" />
            本月社区排行榜
          </CardTitle>
          <button
            onClick={() => fetchRanking(true)}
            disabled={refreshing}
            className="text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            title="手动刷新"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
        {lastUpdate && (
          <p className="text-[10px] text-muted-foreground">
            更新于 {lastUpdate.toLocaleTimeString("zh-CN")} · 每 30 秒自动刷新
          </p>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground text-sm flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            加载中...
          </div>
        ) : ranking.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            暂无公开用户参与排名
          </div>
        ) : (
          <div className="space-y-3">
            {ranking.map((entry, index) => (
              <div key={`${entry.userId}-${index}`} className="flex items-center gap-3">
                <div className="w-8 text-center shrink-0">
                  {index < 3 ? (
                    <Badge variant="outline" className={`text-[10px] px-1.5 ${rankBadges[index].className}`}>
                      {rankBadges[index].label}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">{index + 1}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium truncate block">{entry.displayName}</span>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-semibold">{entry.totalProblems} 题</div>
                  <div className="text-xs text-muted-foreground">
                    正确率 {entry.accuracy}% · {entry.activeDays} 天
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
