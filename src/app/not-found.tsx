import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileQuestion className="h-5 w-5 text-muted-foreground" />
            <CardTitle>页面不存在</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            你访问的页面可能已被删除、改名，或从未存在。
          </p>
          <Link href="/">
            <Button className="w-full">
              <Home className="h-4 w-4 mr-1" />
              返回首页
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
