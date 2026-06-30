import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateUserCache } from "@/lib/cache";
import { CATEGORIES } from "@/lib/constants";

const VALID_CATEGORIES: string[] = CATEGORIES.map((c) => c.value);

interface ImportRow {
  date: string;
  category: string;
  totalProblems: number;
  correctProblems: number;
  timeMinutes: number;
  notes: string;
}

function parseCSV(text: string): ImportRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    throw new Error("CSV 文件至少需要包含表头和一行数据");
  }

  // 跳过表头
  const dataLines = lines.slice(1);
  const rows: ImportRow[] = [];

  for (let i = 0; i < dataLines.length; i++) {
    const line = dataLines[i];
    // 简单 CSV 解析（支持双引号包裹含逗号的字段）
    const fields: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        if (inQuotes && line[j + 1] === '"') {
          current += '"';
          j++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        fields.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    fields.push(current.trim());

    if (fields.length < 6) {
      throw new Error(`第 ${i + 2} 行：列数不足，至少需要 6 列（日期、类别、总题数、正确题数、耗时、备注）`);
    }

    const date = fields[0];
    const category = fields[1];
    const totalProblems = parseInt(fields[2]);
    const correctProblems = parseInt(fields[3]);
    // fields[4] 是正确率，可以忽略，自动计算
    const timeMinutes = parseInt(fields[5]);
    const notes = fields[6] || "";

    // 验证日期格式
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date).getTime())) {
      throw new Error(`第 ${i + 2} 行：日期格式错误，应为 YYYY-MM-DD`);
    }

    // 验证类别
    if (!VALID_CATEGORIES.includes(category)) {
      throw new Error(
        `第 ${i + 2} 行：类别 "${category}" 不合法，可选值：${VALID_CATEGORIES.join("、")}`
      );
    }

    if (isNaN(totalProblems) || totalProblems <= 0) {
      throw new Error(`第 ${i + 2} 行：总题数必须为正整数`);
    }

    if (isNaN(correctProblems) || correctProblems < 0) {
      throw new Error(`第 ${i + 2} 行：正确题数必须为非负整数`);
    }

    if (correctProblems > totalProblems) {
      throw new Error(`第 ${i + 2} 行：正确题数不能大于总题数`);
    }

    if (isNaN(timeMinutes) || timeMinutes <= 0) {
      throw new Error(`第 ${i + 2} 行：耗时必须为正整数`);
    }

    rows.push({ date, category, totalProblems, correctProblems, timeMinutes, notes });
  }

  return rows;
}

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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "请上传 CSV 文件" }, { status: 400 });
    }

    if (!file.name.endsWith(".csv") && file.type !== "text/csv") {
      return NextResponse.json({ error: "仅支持 CSV 文件" }, { status: 400 });
    }

    const text = await file.text();
    const rows = parseCSV(text);

    if (rows.length === 0) {
      return NextResponse.json({ error: "CSV 文件中没有有效数据" }, { status: 400 });
    }

    // 批量插入
    const created = await prisma.trainingRecord.createMany({
      data: rows.map((r) => ({
        date: new Date(r.date),
        category: r.category,
        totalProblems: r.totalProblems,
        correctProblems: r.correctProblems,
        timeMinutes: r.timeMinutes,
        notes: r.notes || null,
        userId: user.id,
      })),
    });

    invalidateUserCache(user.id);
    return NextResponse.json({
      message: `成功导入 ${created.count} 条记录`,
      count: created.count,
    });
  } catch (error) {
    console.error("导入失败:", error);
    const message = error instanceof Error ? error.message : "导入失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
