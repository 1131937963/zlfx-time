import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateUserCache } from "@/lib/cache";
import { Prisma } from "@prisma/client";

// 获取所有记录
export async function GET(req: Request) {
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

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const sortBy = searchParams.get("sortBy") || "date";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    const where: Prisma.TrainingRecordWhereInput = { userId: user.id };

    if (category && category !== "all") {
      where.category = category;
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) {
        where.date.gte = new Date(startDate);
      }
      if (endDate) {
        where.date.lte = new Date(endDate);
      }
    }

    const records = await prisma.trainingRecord.findMany({
      where,
      orderBy: {
        [sortBy]: sortOrder,
      },
      take: 500,
    });

    return NextResponse.json(records);
  } catch (error) {
    console.error("获取记录失败:", error);
    return NextResponse.json({ error: "获取记录失败" }, { status: 500 });
  }
}

// 创建新记录
export async function POST(req: Request) {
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

    if (!date || !category || !totalProblems || !timeMinutes) {
      return NextResponse.json({ error: "请填写必要字段" }, { status: 400 });
    }

    if (parseInt(correctProblems) > parseInt(totalProblems)) {
      return NextResponse.json({ error: "正确题数不能大于总题数" }, { status: 400 });
    }

    let record;
    try {
      record = await prisma.trainingRecord.create({
        data: {
          date: new Date(date),
          category,
          totalProblems: parseInt(totalProblems),
          correctProblems: parseInt(correctProblems) || 0,
          timeMinutes: parseInt(timeMinutes),
          notes: notes || null,
          userId: user.id,
        },
      });
    } catch (e: unknown) {
      if (
        typeof e === "object" &&
        e !== null &&
        "code" in e &&
        (e as { code: string }).code === "P2002"
      ) {
        return NextResponse.json(
          { error: "该日期该科目已有记录，请编辑已有记录或选择其他日期/科目" },
          { status: 409 }
        );
      }
      throw e;
    }

    invalidateUserCache(user.id);
    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    console.error("创建记录失败:", error);
    return NextResponse.json({ error: "创建记录失败" }, { status: 500 });
  }
}
