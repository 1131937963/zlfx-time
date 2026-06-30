import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateUserCache } from "@/lib/cache";

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    const { isPublic, displayName } = await req.json();

    // 后端校验 displayName：允许 null/空，但非空时限制 1-15 字符
    let normalizedDisplay: string | null = null;
    if (displayName !== undefined && displayName !== null && displayName !== "") {
      const trimmed = String(displayName).trim();
      if (trimmed.length === 0) {
        normalizedDisplay = null;
      } else if (trimmed.length > 15) {
        return NextResponse.json(
          { error: "昵称不能超过 15 个字符" },
          { status: 400 }
        );
      } else {
        normalizedDisplay = trimmed;
      }
    }

    let user;
    try {
      user = await prisma.user.update({
        where: { email: session.user.email },
        data: {
          isPublic: !!isPublic,
          ...(normalizedDisplay !== undefined && { displayName: normalizedDisplay }),
        },
      });
    } catch (e: unknown) {
      // P2002: 唯一约束冲突（displayName 已被其他用户占用）
      if (
        typeof e === "object" &&
        e !== null &&
        "code" in e &&
        (e as { code: string }).code === "P2002"
      ) {
        return NextResponse.json(
          { error: "该昵称已被使用，请换一个" },
          { status: 409 }
        );
      }
      throw e;
    }

    // 失效该用户的排行榜/统计缓存，避免脏读
    invalidateUserCache(user.id);

    return NextResponse.json({
      isPublic: user.isPublic,
      displayName: user.displayName,
    });
  } catch (error) {
    console.error("更新隐私设置失败:", error);
    return NextResponse.json({ error: "更新隐私设置失败" }, { status: 500 });
  }
}
