"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, User, Mail, Calendar, Hash, Lock, CheckCircle, Target } from "lucide-react";
import { format } from "date-fns";

interface UserInfo {
  id: string;
  email: string;
  name: string | null;
  isPublic: boolean;
  displayName: string | null;
  createdAt: string;
  _count: { records: number };
}

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // 昵称编辑
  const [name, setName] = useState("");
  const [nameSaving, setNameSaving] = useState(false);
  const [nameSuccess, setNameSuccess] = useState(false);

  // 密码修改
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // 每日目标
  const [targetProblems, setTargetProblems] = useState(30);
  const [goalSaving, setGoalSaving] = useState(false);
  const [goalSuccess, setGoalSuccess] = useState(false);

  // 隐私与社区排名
  const [isPublic, setIsPublic] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [privacySaving, setPrivacySaving] = useState(false);
  const [privacySuccess, setPrivacySuccess] = useState(false);
  const [privacyError, setPrivacyError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    async function fetchUser() {
      try {
        const [userRes, goalRes] = await Promise.all([
          fetch("/api/user"),
          fetch("/api/goal"),
        ]);
        if (userRes.ok) {
          const data = await userRes.json();
          setUserInfo(data);
          setName(data.name || "");
          setIsPublic(!!data.isPublic);
          setDisplayName(data.displayName || "");
        }
        if (goalRes.ok) {
          const goalData = await goalRes.json();
          setTargetProblems(goalData.targetProblems || 30);
        }
      } catch (error) {
        console.error("获取用户信息失败:", error);
      } finally {
        setLoading(false);
      }
    }

    if (session) {
      fetchUser();
    }
  }, [session]);

  const handleNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setNameSaving(true);
    setNameSuccess(false);

    try {
      const res = await fetch("/api/user", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (res.ok) {
        setNameSuccess(true);
        await update({ name });
        if (userInfo) {
          setUserInfo({ ...userInfo, name });
        }
        setTimeout(() => setNameSuccess(false), 3000);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setNameSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess(false);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("请填写所有密码字段");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("新密码与确认密码不一致");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("新密码长度至少为 6 位");
      return;
    }

    setPasswordSaving(true);

    try {
      const res = await fetch("/api/user/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();

      if (res.ok) {
        setPasswordSuccess(true);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => setPasswordSuccess(false), 3000);
      } else {
        setPasswordError(data.error || "密码修改失败");
      }
    } catch {
      setPasswordError("网络错误，请稍后再试");
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGoalSaving(true);
    setGoalSuccess(false);

    try {
      const res = await fetch("/api/goal", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetProblems }),
      });

      if (res.ok) {
        setGoalSuccess(true);
        setTimeout(() => setGoalSuccess(false), 3000);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setGoalSaving(false);
    }
  };

  const handlePrivacySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrivacySaving(true);
    setPrivacySuccess(false);
    setPrivacyError("");

    try {
      const res = await fetch("/api/user/privacy", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic, displayName }),
      });

      const data = await res.json();
      if (res.ok) {
        setPrivacySuccess(true);
        if (userInfo) {
          setUserInfo({ ...userInfo, isPublic, displayName });
        }
        setTimeout(() => setPrivacySuccess(false), 3000);
      } else {
        // 409: 昵称已被占用；其他: 后端返回的 error 文案
        setPrivacyError(data.error || "保存失败");
      }
    } catch {
      setPrivacyError("网络错误，请稍后再试");
    } finally {
      setPrivacySaving(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">个人设置</h1>

      <div className="grid gap-6 md:grid-cols-2">
        {/* 基本信息 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              基本信息
            </CardTitle>
            <CardDescription>您的账户注册信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">用户 ID</Label>
              <div className="flex items-center gap-2 text-sm bg-muted/50 px-3 py-2 rounded-md font-mono">
                <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                {userInfo?.id}
              </div>
            </div>
            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">电子邮箱</Label>
              <div className="flex items-center gap-2 text-sm bg-muted/50 px-3 py-2 rounded-md">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                {userInfo?.email}
              </div>
            </div>
            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">注册时间</Label>
              <div className="flex items-center gap-2 text-sm bg-muted/50 px-3 py-2 rounded-md">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                {userInfo?.createdAt && format(new Date(userInfo.createdAt), "yyyy-MM-dd HH:mm")}
              </div>
            </div>
            <div className="grid gap-1">
              <Label className="text-xs text-muted-foreground">累计训练记录</Label>
              <div className="text-sm font-medium px-3">
                {userInfo?._count.records} 条记录
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 每日目标设置 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              训练目标
            </CardTitle>
            <CardDescription>设置您每天的刷题目标数量</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGoalSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="targetProblems">每日目标题数</Label>
                <Input
                  id="targetProblems"
                  type="number"
                  min="1"
                  max="1000"
                  value={targetProblems}
                  onChange={(e) => setTargetProblems(parseInt(e.target.value) || 0)}
                  required
                />
              </div>
              <Button type="submit" disabled={goalSaving} className="w-full">
                {goalSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    保存中...
                  </>
                ) : goalSuccess ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4 text-green-400" />
                    已保存
                  </>
                ) : (
                  "保存目标"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 修改昵称 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">修改名称</CardTitle>
            <CardDescription>更新您在应用内显示的名称</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleNameSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">名称</Label>
                <Input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="输入新名称"
                  maxLength={20}
                  required
                />
              </div>
              <Button type="submit" disabled={nameSaving} className="w-full">
                {nameSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    保存中...
                  </>
                ) : nameSuccess ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4 text-green-400" />
                    已更新
                  </>
                ) : (
                  "保存修改"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 隐私与社区排名设置 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">隐私与社区排名</CardTitle>
            <CardDescription>选择是否参与本月社区排行榜</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePrivacySubmit} className="space-y-4">
              <div className="flex items-center justify-between space-x-2 py-2">
                <div className="space-y-0.5">
                  <Label htmlFor="isPublic">参与社区排名</Label>
                  <p className="text-xs text-muted-foreground">
                    开启后，您的月度总刷题数和正确率将公开展示在排行榜上。
                  </p>
                </div>
                <input
                  id="isPublic"
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
              </div>

              {isPublic && (
                <div className="space-y-2">
                  <Label htmlFor="displayName">排行榜显示代号</Label>
                  <Input
                    id="displayName"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="留空默认展示用户名称"
                    maxLength={15}
                  />
                </div>
              )}

              {privacyError && (
                <p className="text-sm font-medium text-destructive">{privacyError}</p>
              )}

              <Button type="submit" disabled={privacySaving} className="w-full">
                {privacySaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    保存中...
                  </>
                ) : privacySuccess ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4 text-green-400" />
                    已保存
                  </>
                ) : (
                  "保存隐私设置"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 修改密码 */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" />
              修改密码
            </CardTitle>
            <CardDescription>定期修改密码以保障账户安全</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-lg">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">当前密码</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">新密码</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">确认新密码</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              {passwordError && (
                <p className="text-sm font-medium text-destructive">{passwordError}</p>
              )}

              <Button type="submit" disabled={passwordSaving}>
                {passwordSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    修改中...
                  </>
                ) : passwordSuccess ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4 text-green-400" />
                    修改成功
                  </>
                ) : (
                  "修改密码"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
