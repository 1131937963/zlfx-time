"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// 全局错误边界：捕获 root layout 的错误（error.tsx 无法捕获 layout 错误）
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("全局错误:", error);
  }, [error]);

  return (
    <html lang="zh-CN">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          background: "#0a0a0a",
          color: "#fafafa",
          padding: "1rem",
        }}
      >
        <div style={{ maxWidth: 400, textAlign: "center" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>
            应用发生严重错误
          </h1>
          <p style={{ color: "#a1a1a1", marginBottom: "1.5rem", fontSize: "0.875rem" }}>
            整个应用无法正常加载，请尝试刷新页面。如果问题持续，请联系管理员。
          </p>
          <Button onClick={reset} variant="default">
            重新加载
          </Button>
        </div>
      </body>
    </html>
  );
}
