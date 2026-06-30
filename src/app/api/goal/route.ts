import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateUserCache } from "@/lib/cache";

async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  return prisma.user.findUnique({ where: { email: session.user.email } });
}

// 获取当前用户的目标（不存在则自动创建默认值 30）
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    let goal = await prisma.dailyGoal.findUnique({ where: { userId: user.id } });
    if (!goal) {
      goal = await prisma.dailyGoal.create({
        data: { userId: user.id, targetProblems: 30 },
      });
    }
    return NextResponse.json(goal);
  } catch (error) {
    console.error("获取目标失败:", error);
    return NextResponse.json({ error: "获取目标失败" }, { status: 500 });
  }
}

// 更新目标
export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    const body = await req.json();
    const target = parseInt(String(body.targetProblems));

    if (isNaN(target) || target < 1 || target > 9999) {
      return NextResponse.json({ error: "目标值必须为 1-9999 之间的整数" }, { status: 400 });
    }

    const goal = await prisma.dailyGoal.upsert({
      where: { userId: user.id },
      update: { targetProblems: target },
      create: { userId: user.id, targetProblems: target },
    });

    invalidateUserCache(user.id);
    return NextResponse.json(goal);
  } catch (error) {
    console.error("更新目标失败:", error);
    return NextResponse.json({ error: "更新目标失败" }, { status: 500 });
  }
}
