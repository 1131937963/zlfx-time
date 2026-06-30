import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateUserCache } from "@/lib/cache";

// 更新记录
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    const body = await req.json();
    const { date, category, totalProblems, correctProblems, timeMinutes, notes } = body;

    // 验证记录属于当前用户
    const existingRecord = await prisma.trainingRecord.findFirst({
      where: {
        id: params.id,
        userId: user.id,
      },
    });

    if (!existingRecord) {
      return NextResponse.json({ error: "记录不存在" }, { status: 404 });
    }

    const record = await prisma.trainingRecord.update({
      where: { id: params.id },
      data: {
        date: date ? new Date(date) : undefined,
        category,
        totalProblems: totalProblems ? parseInt(totalProblems) : undefined,
        correctProblems: correctProblems !== undefined ? parseInt(correctProblems) : undefined,
        timeMinutes: timeMinutes ? parseInt(timeMinutes) : undefined,
        notes,
      },
    });

    invalidateUserCache(user.id);
    return NextResponse.json(record);
  } catch (error) {
    console.error("更新记录失败:", error);
    return NextResponse.json({ error: "更新记录失败" }, { status: 500 });
  }
}

// 删除记录
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    // 验证记录属于当前用户
    const existingRecord = await prisma.trainingRecord.findFirst({
      where: {
        id: params.id,
        userId: user.id,
      },
    });

    if (!existingRecord) {
      return NextResponse.json({ error: "记录不存在" }, { status: 404 });
    }

    await prisma.trainingRecord.delete({
      where: { id: params.id },
    });

    invalidateUserCache(user.id);
    return NextResponse.json({ message: "删除成功" });
  } catch (error) {
    console.error("删除记录失败:", error);
    return NextResponse.json({ error: "删除记录失败" }, { status: 500 });
  }
}
