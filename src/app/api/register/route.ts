import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// 简单邮箱格式校验：user@domain.tld
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// 密码强度：至少 6 位，且必须同时包含字母和数字
function isValidPassword(password: string): boolean {
  if (password.length < 6) return false;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  return hasLetter && hasNumber;
}

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json();

    // 1. 基础校验
    if (!email || !password) {
      return NextResponse.json(
        { error: "邮箱和密码不能为空" },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    // 2. 邮箱格式
    if (!isValidEmail(normalizedEmail)) {
      return NextResponse.json(
        { error: "邮箱格式不正确" },
        { status: 400 }
      );
    }

    // 3. 密码强度
    if (!isValidPassword(String(password))) {
      return NextResponse.json(
        { error: "密码至少 6 位，且必须同时包含字母和数字" },
        { status: 400 }
      );
    }

    // 4. 邮箱长度限制（防恶意长字符串）
    if (normalizedEmail.length > 100) {
      return NextResponse.json(
        { error: "邮箱过长" },
        { status: 400 }
      );
    }

    // 5. 重复检查
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "该邮箱已注册" },
        { status: 409 }
      );
    }

    // 6. 加密存储
    const hashedPassword = await bcrypt.hash(String(password), 10);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        name: name ? String(name).trim().slice(0, 30) : null,
      },
    });

    return NextResponse.json({
      id: user.id,
      email: user.email,
    });
  } catch (error) {
    console.error("注册失败:", error);
    return NextResponse.json({ error: "注册失败" }, { status: 500 });
  }
}
