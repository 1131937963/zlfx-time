"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { CheckCircle2, Flame, Target, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "goal" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  description?: string;
  icon?: "target" | "flame" | "check";
}

interface ToastContextType {
  show: (toast: Omit<ToastItem, "id">) => void;
  goalAchieved: (streakDays: number) => void;
}

const ToastContext = createContext<ToastContextType>({
  show: () => {},
  goalAchieved: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

const ICONS = {
  target: Target,
  flame: Flame,
  check: CheckCircle2,
};

const TYPE_STYLES: Record<ToastType, string> = {
  success: "border-green-500/50 bg-green-500/10",
  goal: "border-primary/60 bg-gradient-to-r from-primary/15 to-green-500/15",
  info: "border-blue-500/40 bg-blue-500/10",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => remove(id), 4500);
  }, [remove]);

  const goalAchieved = useCallback((streakDays: number) => {
    show({
      type: "goal",
      title: "🎉 今日目标已达成！",
      description: streakDays > 1 ? `已连续打卡 ${streakDays} 天，太强了！` : "继续保持，明天也要加油~",
      icon: streakDays > 1 ? "flame" : "target",
    });
  }, [show]);

  return (
    <ToastContext.Provider value={{ show, goalAchieved }}>
      {children}
      {/* Toast 列表 */}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[calc(100vw-2rem)] sm:w-96 pointer-events-none">
        {toasts.map((t) => {
          const Icon = t.icon ? ICONS[t.icon] : null;
          return (
            <div
              key={t.id}
              className={cn(
                "pointer-events-auto rounded-lg border p-3 shadow-lg backdrop-blur",
                "bg-card text-card-foreground",
                "animate-in slide-in-from-top-2 fade-in-0",
                TYPE_STYLES[t.type]
              )}
            >
              <div className="flex items-start gap-3">
                {Icon && <Icon className="h-5 w-5 shrink-0 mt-0.5 text-primary" />}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{t.title}</div>
                  {t.description && (
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t.description}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => remove(t.id)}
                  className="text-muted-foreground hover:text-foreground shrink-0 -mr-1 -mt-1 p-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
