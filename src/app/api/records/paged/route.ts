import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordsCache, cached, TTLCache } from "@/lib/cache";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

/**
 * Cursor 分页 + 无限滚动接口
 *
 * Query:
 *   cursor  - 上一页最后一条记录的 id（首次不传）
 *   take    - 每页大小，默认 30，最大 100
 *   category / startDate / endDate / sortBy / sortOrder - 同原接口
 *
 * Response:
 *   { items: Record[], nextCursor: string | null, hasMore: boolean, total: number }
 */
export async function GET(req: Request) {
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

    const { searchParams } = new URL(req.url);
    const cursor = searchParams.get("cursor");
    const take = Math.min(100, Math.max(1, parseInt(searchParams.get("take") || "30")));
    const category = searchParams.get("category");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const sortBy = searchParams.get("sortBy") || "date";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    const where: Prisma.TrainingRecordWhereInput = { userId: user.id };
    if (category && category !== "all") where.category = category;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    // 缓存键（不含 cursor，让分页共享筛选结果的前 N 条）
    const cacheKey = `records:${user.id}:p:${take}:${category || "all"}:${startDate || ""}:${endDate || ""}:${sortBy}:${sortOrder}`;

    // 缓存：只缓存首屏 + 命中筛选条件对应的 total
    const totalCache = recordsCache as TTLCache<{ total: number }>;
    const result = await cached<{ total: number }>(totalCache, cacheKey, async () => {
      const total = await prisma.trainingRecord.count({ where });
      return { total };
    });

    const items = await prisma.trainingRecord.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      take: take + 1, // 多取一条用于判断 hasMore
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = items.length > take;
    const realItems = hasMore ? items.slice(0, take) : items;
    const nextCursor = hasMore ? realItems[realItems.length - 1].id : null;

    return NextResponse.json({
      items: realItems,
      nextCursor,
      hasMore,
      total: result.total,
    });
  } catch (error) {
    console.error("分页查询失败:", error);
    return NextResponse.json({ error: "查询失败" }, { status: 500 });
  }
}
