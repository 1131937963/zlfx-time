"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import TrainingRecordForm from "@/components/TrainingRecordForm";
import {
  Plus,
  Loader2,
  Pencil,
  Trash2,
  ArrowUpDown,
  Download,
  Upload,
  FileUp,
  CheckCircle,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/components/Toast";
import { ALL_CATEGORIES_FILTER, CATEGORY_BADGE_COLORS } from "@/lib/constants";

interface TrainingRecord {
  id: string;
  date: string;
  category: string;
  totalProblems: number;
  correctProblems: number;
  timeMinutes: number;
  notes: string | null;
}

const PAGE_SIZE = 30;

export default function RecordsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [records, setRecords] = useState<TrainingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TrainingRecord | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<TrainingRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [showImport, setShowImport] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: boolean; message: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // 无限滚动哨兵
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  /**
   * 加载记录（分页）：
   * - cursor 为空 → 首屏加载
   * - cursor 有值 → 加载下一页
   */
  const fetchRecords = useCallback(
    async (cursor: string | null, append: boolean) => {
      if (append) setLoadingMore(true);
      try {
        const params = new URLSearchParams();
        if (categoryFilter !== "all") params.set("category", categoryFilter);
        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);
        params.set("sortBy", sortBy);
        params.set("sortOrder", sortOrder);
        params.set("take", String(PAGE_SIZE));
        if (cursor) params.set("cursor", cursor);

        const res = await fetch(`/api/records/paged?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setRecords((prev) => (append ? [...prev, ...data.items] : data.items));
          setNextCursor(data.nextCursor);
          setHasMore(data.hasMore);
          setTotal(data.total);
        }
      } catch (error) {
        console.error("获取记录失败:", error);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [categoryFilter, startDate, endDate, sortBy, sortOrder]
  );

  // 筛选/排序变化 → 重置列表
  useEffect(() => {
    if (session) {
      setLoading(true);
      setRecords([]);
      setNextCursor(null);
      setHasMore(true);
      fetchRecords(null, false);
    }
  }, [session, fetchRecords]);

  // 无限滚动：监听哨兵元素
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && hasMore && !loadingMore && !loading && nextCursor) {
          fetchRecords(nextCursor, true);
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loading, nextCursor, fetchRecords]);

  const handleCreateRecord = async (formData: {
    date: string;
    category: string;
    totalProblems: string;
    correctProblems: string;
    timeMinutes: string;
    notes: string;
  }) => {
    const res = await fetch("/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "创建失败");
    }

    toast.show({ type: "success", title: "记录已创建", icon: "check" });
    setLoading(true);
    setRecords([]);
    setNextCursor(null);
    setHasMore(true);
    await fetchRecords(null, false);
  };

  const handleUpdateRecord = async (formData: {
    date: string;
    category: string;
    totalProblems: string;
    correctProblems: string;
    timeMinutes: string;
    notes: string;
  }) => {
    if (!editingRecord) return;

    const res = await fetch(`/api/records/${editingRecord.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "更新失败");
    }

    setEditingRecord(null);
    toast.show({ type: "success", title: "记录已更新", icon: "check" });
    setLoading(true);
    setRecords([]);
    setNextCursor(null);
    setHasMore(true);
    await fetchRecords(null, false);
  };

  const handleDeleteRecord = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/records/${deleteConfirm.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleteConfirm(null);
        toast.show({ type: "success", title: "记录已删除", icon: "check" });
        setRecords((prev) => prev.filter((r) => r.id !== deleteConfirm.id));
        setTotal((t) => Math.max(0, t - 1));
      }
    } catch (error) {
      console.error("删除失败:", error);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/records/export");
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `training_records_${format(new Date(), "yyyyMMdd")}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.show({ type: "success", title: "导出成功", icon: "check" });
      }
    } catch (error) {
      console.error("导出失败:", error);
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (file: File) => {
    setImporting(true);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/records/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setImportResult({ success: true, message: data.message });
        toast.show({ type: "success", title: data.message, icon: "check" });
        setLoading(true);
        setRecords([]);
        setNextCursor(null);
        setHasMore(true);
        await fetchRecords(null, false);
      } else {
        setImportResult({ success: false, message: data.error || "导入失败" });
      }
    } catch {
      setImportResult({ success: false, message: "导入失败，请稍后重试" });
    } finally {
      setImporting(false);
    }
  };

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  // 空列表判断
  const isEmpty = !loading && records.length === 0;

  if (status === "loading" || (loading && records.length === 0)) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-3.5rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!session) return null;

  const getAccuracyColor = (correct: number, total: number) => {
    const ratio = correct / total;
    if (ratio >= 0.8) return "text-green-400";
    if (ratio >= 0.6) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <div className="container mx-auto px-4 py-6 md:py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">历史记录</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {total > 0 ? `共 ${total} 条记录` : "查看和管理你的所有训练记录"}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button variant="outline" onClick={handleExport} disabled={exporting} className="gap-2 w-full sm:w-auto">
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            导出 CSV
          </Button>
          <Button variant="outline" onClick={() => { setShowImport(true); setImportResult(null); }} className="gap-2 w-full sm:w-auto">
            <Upload className="h-4 w-4" />
            导入 CSV
          </Button>
          <Button onClick={() => setShowForm(true)} className="gap-2 w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            新增记录
          </Button>
        </div>
      </div>

      {/* 筛选区域 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 p-3 md:p-4 rounded-lg border bg-card">
        <div>
          <Label className="text-xs mb-1 block">类别</Label>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALL_CATEGORIES_FILTER.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs mb-1 block">开始日期</Label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs mb-1 block">结束日期</Label>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {/* 列表 + 无限滚动 */}
      {isEmpty ? (
        <div className="text-center py-12 text-muted-foreground text-sm rounded-lg border bg-card">
          暂无训练记录，点击 &quot;新增记录&quot; 开始记录吧
        </div>
      ) : (
        <>
          {/* 移动端：卡片布局 */}
          <div className="md:hidden space-y-3">
            {records.map((record) => (
              <div key={record.id} className="rounded-lg border bg-card p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(record.date), "yyyy-MM-dd")}
                    </div>
                    <Badge
                      variant="outline"
                      className={`mt-1 ${CATEGORY_BADGE_COLORS[record.category] || ""}`}
                    >
                      {record.category}
                    </Badge>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setEditingRecord(record)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setDeleteConfirm(record)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-xs text-muted-foreground">题数</div>
                    <div className="text-sm font-medium">
                      {record.correctProblems}/{record.totalProblems}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">正确率</div>
                    <div className={`text-sm font-medium ${getAccuracyColor(record.correctProblems, record.totalProblems)}`}>
                      {((record.correctProblems / record.totalProblems) * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">耗时</div>
                    <div className="text-sm font-medium">{record.timeMinutes}分钟</div>
                  </div>
                </div>
                {record.notes && (
                  <div className="mt-2 text-xs text-muted-foreground truncate">
                    备注：{record.notes}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 桌面端：表格布局 */}
          <div className="hidden md:block rounded-lg border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Button variant="ghost" size="sm" onClick={() => toggleSort("date")} className="gap-1">
                      日期
                      <ArrowUpDown className="h-3 w-3" />
                    </Button>
                  </TableHead>
                  <TableHead>类别</TableHead>
                  <TableHead className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => toggleSort("totalProblems")} className="gap-1">
                      总题数
                      <ArrowUpDown className="h-3 w-3" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right">正确题数</TableHead>
                  <TableHead className="text-right">正确率</TableHead>
                  <TableHead className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => toggleSort("timeMinutes")} className="gap-1">
                      耗时
                      <ArrowUpDown className="h-3 w-3" />
                    </Button>
                  </TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{format(new Date(record.date), "yyyy-MM-dd")}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={CATEGORY_BADGE_COLORS[record.category] || ""}>
                        {record.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{record.totalProblems}</TableCell>
                    <TableCell className="text-right">{record.correctProblems}</TableCell>
                    <TableCell className="text-right">
                      <span className={getAccuracyColor(record.correctProblems, record.totalProblems)}>
                        {((record.correctProblems / record.totalProblems) * 100).toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">{record.timeMinutes}分钟</TableCell>
                    <TableCell className="max-w-[150px] truncate">
                      {record.notes || "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => setEditingRecord(record)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteConfirm(record)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* 无限滚动哨兵 + 状态提示 */}
          <div ref={sentinelRef} className="py-6 text-center">
            {loadingMore ? (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                加载更多...
              </div>
            ) : hasMore ? (
              <div className="text-xs text-muted-foreground">滚动加载更多</div>
            ) : records.length > 0 ? (
              <div className="text-xs text-muted-foreground">
                已加载全部 {records.length} / {total} 条记录
              </div>
            ) : null}
          </div>
        </>
      )}

      <TrainingRecordForm
        open={showForm}
        onOpenChange={setShowForm}
        onSubmit={handleCreateRecord}
      />

      <TrainingRecordForm
        open={!!editingRecord}
        onOpenChange={(open) => {
          if (!open) setEditingRecord(null);
        }}
        onSubmit={handleUpdateRecord}
        initialData={
          editingRecord
            ? {
                id: editingRecord.id,
                date: format(new Date(editingRecord.date), "yyyy-MM-dd"),
                category: editingRecord.category,
                totalProblems: editingRecord.totalProblems,
                correctProblems: editingRecord.correctProblems,
                timeMinutes: editingRecord.timeMinutes,
                notes: editingRecord.notes || "",
              }
            : undefined
        }
        mode="edit"
      />

      <Dialog
        open={!!deleteConfirm}
        onOpenChange={(open) => {
          if (!open) setDeleteConfirm(null);
        }}
      >
        <DialogContent className="max-w-[90vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              确定要删除这条训练记录吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          {deleteConfirm && (
            <div className="py-4 text-sm">
              <p>
                日期：{format(new Date(deleteConfirm.date), "yyyy-MM-dd")}
              </p>
              <p>类别：{deleteConfirm.category}</p>
              <p>
                题数：{deleteConfirm.correctProblems}/{deleteConfirm.totalProblems}
              </p>
            </div>
          )}
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteConfirm(null)}
              className="w-full sm:w-auto"
            >
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteRecord}
              disabled={deleting}
              className="w-full sm:w-auto"
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  删除中...
                </>
              ) : (
                "确认删除"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 导入 CSV 弹窗 */}
      <Dialog open={showImport} onOpenChange={(open) => { if (!open) { setShowImport(false); setImportResult(null); } }}>
        <DialogContent className="max-w-[90vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>批量导入记录</DialogTitle>
            <DialogDescription>
              上传 CSV 文件批量导入训练记录。CSV 格式：日期,类别,总题数,正确题数,正确率(%),耗时(分钟),备注
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleImport(file);
                  e.target.value = "";
                }
              }}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-colors"
            >
              {importing ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">导入中...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <FileUp className="h-8 w-8 text-muted-foreground" />
                  <span className="text-sm font-medium">点击选择 CSV 文件</span>
                  <span className="text-xs text-muted-foreground">
                    支持从本系统导出的 CSV 格式
                  </span>
                </div>
              )}
            </div>

            {importResult && (
              <div
                className={`mt-4 p-3 rounded-md text-sm flex items-center gap-2 ${
                  importResult.success
                    ? "bg-green-400/10 text-green-400"
                    : "bg-destructive/10 text-destructive"
                }`}
              >
                {importResult.success && <CheckCircle className="h-4 w-4 shrink-0" />}
                {importResult.message}
              </div>
            )}

            <div className="mt-4 text-xs text-muted-foreground space-y-1">
              <p className="font-medium">CSV 格式说明：</p>
              <p>表头：日期,类别,总题数,正确题数,正确率(%),耗时(分钟),备注</p>
              <p>日期格式：YYYY-MM-DD（如 2026-06-27）</p>
              <p>类别：资料分析、言语理解、逻辑判断、数量关系、常识判断、模考大赛、时政理论、其他</p>
              <p>正确率列可留空，会自动计算</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowImport(false); setImportResult(null); }} className="w-full sm:w-auto">
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
