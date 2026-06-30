"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Flame, Bell, X, BellOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface GoalAlert {
  level: "none" | "info" | "warning" | "danger";
  message: string;
}

interface GoalAlertBannerProps {
  alert: GoalAlert;
  streakDays: number;
  onAddRecord: () => void;
}

const STORAGE_KEY = "zlfx-goal-banner-dismissed";

export default function GoalAlertBanner({ alert, streakDays, onAddRecord }: GoalAlertBannerProps) {
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem(STORAGE_KEY) === "1";
  });
  const [notifState, setNotifState] = useState<"idle" | "granted" | "denied" | "unsupported">("idle");

  if (alert.level === "none" || dismissed) return null;

  const levelConfig = {
    info: {
      bg: "bg-blue-500/10 border-blue-500/30",
      icon: "text-blue-500",
      title: "打卡提醒",
      Icon: Bell,
    },
    warning: {
      bg: "bg-yellow-500/10 border-yellow-500/30",
      icon: "text-yellow-500",
      title: "未达标",
      Icon: AlertTriangle,
    },
    danger: {
      bg: "bg-red-500/10 border-red-500/30",
      icon: "text-red-500",
      title: streakDays > 0 ? "连胜即将中断" : "打卡提醒",
      Icon: Flame,
    },
  };

  const config = levelConfig[alert.level];
  const { Icon } = config;

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, "1");
    }
  };

  const handleEnableNotif = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifState("unsupported");
      return;
    }
    if (Notification.permission === "granted") {
      setNotifState("granted");
      return;
    }
    if (Notification.permission === "denied") {
      setNotifState("denied");
      return;
    }
    const res = await Notification.requestPermission();
    setNotifState(res === "granted" ? "granted" : "denied");
  };

  return (
    <div
      className={cn(
        "rounded-lg border p-3 md:p-4 flex items-start gap-3 animate-in slide-in-from-top-2",
        config.bg
      )}
    >
      <Icon className={cn("h-5 w-5 shrink-0 mt-0.5", config.icon)} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium">{config.title}</span>
          {streakDays > 0 && alert.level !== "info" && (
            <span className="inline-flex items-center gap-0.5 text-xs px-1.5 py-0.5 rounded-full bg-orange-500/20 text-orange-500">
              <Flame className="h-3 w-3" />
              {streakDays} 连胜
            </span>
          )}
        </div>
        <p className="text-xs md:text-sm text-muted-foreground mt-1">{alert.message}</p>

        <div className="flex flex-wrap gap-2 mt-2.5">
          <Button
            size="sm"
            variant="default"
            onClick={onAddRecord}
            className="h-7 text-xs"
          >
            立即记录
          </Button>
          {alert.level === "danger" && notifState !== "granted" && notifState !== "denied" && notifState !== "unsupported" && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleEnableNotif}
              className="h-7 text-xs gap-1"
            >
              <Bell className="h-3 w-3" />
              开启通知
            </Button>
          )}
          {notifState === "granted" && (
            <span className="inline-flex items-center gap-1 text-xs text-green-500 h-7 px-2">
              <Bell className="h-3 w-3" />
              通知已开启
            </span>
          )}
          {notifState === "denied" && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground h-7 px-2">
              <BellOff className="h-3 w-3" />
              通知已拒绝
            </span>
          )}
        </div>
      </div>
      <Button
        size="icon"
        variant="ghost"
        onClick={handleDismiss}
        className="h-6 w-6 shrink-0 opacity-60 hover:opacity-100"
        title="本次会话不再提示"
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
