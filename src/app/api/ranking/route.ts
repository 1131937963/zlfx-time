import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth } from "date-fns";
import { statsCache, cached, TTLCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

interface RankEntry {
  userId: string;
  displayName: string;
  totalProblems: number;
  accuracy: number;
  activeDays: number;
  totalMinutes: number;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    // 排行榜走 30s 缓存；按"年-月"分桶，跨月自动新 key
    // 用户提交记录时会通过 invalidateUserCache 主动失效
    const monthBucket = `${now.getFullYear()}-${now.getMonth() + 1}`;
    const cacheKey = `stats:ranking:${monthBucket}`;

    const rankCache = statsCache as TTLCache<RankEntry[]>;
    const ranking = await cached<RankEntry[]>(rankCache, cacheKey, async () => {
      // 只查询公开参与排名的用户，限制最多 100 名
      const users = await prisma.user.findMany({
        where: { isPublic: true },
        take: 100,
        select: {
          id: true,
          displayName: true,
          name: true,
          records: {
            where: {
              date: { gte: monthStart, lte: monthEnd },
            },
            select: {
              totalProblems: true,
              correctProblems: true,
              timeMinutes: true,
              date: true,
            },
          },
        },
      });

      // 聚合每位用户本月数据
      return users
        .map((u) => {
          const total = u.records.reduce((s, r) => s + r.totalProblems, 0);
          const correct = u.records.reduce((s, r) => s + r.correctProblems, 0);
          const minutes = u.records.reduce((s, r) => s + r.timeMinutes, 0);
          const accuracy = total > 0 ? (correct / total) * 100 : 0;

          // 计算活跃天数
          const activeDays = new Set(
            u.records.map((r) => {
              try {
                return new Date(r.date).toISOString().split("T")[0];
              } catch {
                return "";
              }
            }).filter(Boolean)
          ).size;

          return {
            userId: u.id,
            displayName: u.displayName || u.name || "匿名用户",
            totalProblems: total,
            accuracy: Math.round(accuracy * 10) / 10,
            activeDays,
            totalMinutes: minutes,
          };
        })
        .filter((u) => u.totalProblems > 0)
        // 排序：题数 → 正确率 → 活跃天数（三级并列处理）
        .sort(
          (a, b) =>
            b.totalProblems - a.totalProblems ||
            b.accuracy - a.accuracy ||
            b.activeDays - a.activeDays
        );
    }, 30 * 1000); // 30 秒 TTL，兼顾实时性与性能

    return NextResponse.json(ranking);
  } catch (error) {
    console.error("获取排行榜失败:", error);
    return NextResponse.json({ error: "获取排行榜失败" }, { status: 500 });
  }
}
