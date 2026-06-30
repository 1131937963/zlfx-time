import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { format } from "date-fns";

export async function GET() {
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

    const records = await prisma.trainingRecord.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
    });

    // 生成 CSV 内容
    const header = "日期,类别,总题数,正确题数,正确率(%),耗时(分钟),备注";
    const rows = records.map((r) => {
      const accuracy = r.totalProblems > 0
        ? ((r.correctProblems / r.totalProblems) * 100).toFixed(1)
        : "0.0";
      const notes = r.notes ? `"${r.notes.replace(/"/g, '""')}"` : "";
      return [
        format(new Date(r.date), "yyyy-MM-dd"),
        r.category,
        r.totalProblems,
        r.correctProblems,
        accuracy,
        r.timeMinutes,
        notes,
      ].join(",");
    });

    const csv = [header, ...rows].join("\n");

    // 添加 BOM 头，确保 Excel 打开中文不乱码
    const bom = "\uFEFF";
    const blob = new Blob([bom + csv], { type: "text/csv;charset=utf-8;" });

    return new NextResponse(blob, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="training_records_${format(new Date(), "yyyyMMdd")}.csv"`,
      },
    });
  } catch (error) {
    console.error("导出失败:", error);
    return NextResponse.json({ error: "导出失败" }, { status: 500 });
  }
}
