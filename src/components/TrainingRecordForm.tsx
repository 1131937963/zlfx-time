"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";

interface TrainingRecordFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: FormData) => Promise<void>;
  initialData?: {
    id?: string;
    date: string;
    category: string;
    totalProblems: number;
    correctProblems: number;
    timeMinutes: number;
    notes: string;
  };
  mode?: "create" | "edit";
}

interface FormData {
  date: string;
  category: string;
  totalProblems: string;
  correctProblems: string;
  timeMinutes: string;
  notes: string;
}

export default function TrainingRecordForm({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  mode = "create",
}: TrainingRecordFormProps) {
  const [formData, setFormData] = useState<FormData>({
    date: new Date().toISOString().split("T")[0],
    category: "",
    totalProblems: "",
    correctProblems: "",
    timeMinutes: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialData) {
      setFormData({
        date: initialData.date,
        category: initialData.category,
        totalProblems: initialData.totalProblems.toString(),
        correctProblems: initialData.correctProblems.toString(),
        timeMinutes: initialData.timeMinutes.toString(),
        notes: initialData.notes,
      });
    } else {
      setFormData({
        date: new Date().toISOString().split("T")[0],
        category: "",
        totalProblems: "",
        correctProblems: "",
        timeMinutes: "",
        notes: "",
      });
    }
    setError("");
  }, [initialData, open]);

  const accuracy =
    formData.totalProblems && formData.correctProblems
      ? (
          (parseInt(formData.correctProblems) /
            parseInt(formData.totalProblems)) *
          100
        ).toFixed(1)
      : "0.0";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.category) {
      setError("请选择类别");
      return;
    }

    if (parseInt(formData.correctProblems) > parseInt(formData.totalProblems)) {
      setError("正确题数不能大于总题数");
      return;
    }

    setLoading(true);
    try {
      await onSubmit(formData);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "新增训练记录" : "编辑训练记录"}
          </DialogTitle>
          <DialogDescription>
            记录你的刷题训练数据，正确率会自动计算。
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
              <Label htmlFor="date" className="sm:text-right">
                日期
              </Label>
              <Input
                id="date"
                type="date"
                className="sm:col-span-3"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
              <Label htmlFor="category" className="sm:text-right">
                类别
              </Label>
              <Select
                value={formData.category}
                onValueChange={(value) =>
                  setFormData({ ...formData, category: value })
                }
              >
                <SelectTrigger className="sm:col-span-3">
                  <SelectValue placeholder="选择类别" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
              <Label htmlFor="totalProblems" className="sm:text-right">
                总题数
              </Label>
              <Input
                id="totalProblems"
                type="number"
                min="1"
                className="sm:col-span-3"
                placeholder="输入总题数"
                value={formData.totalProblems}
                onChange={(e) =>
                  setFormData({ ...formData, totalProblems: e.target.value })
                }
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
              <Label htmlFor="correctProblems" className="sm:text-right">
                正确题数
              </Label>
              <Input
                id="correctProblems"
                type="number"
                min="0"
                className="sm:col-span-3"
                placeholder="输入正确题数"
                value={formData.correctProblems}
                onChange={(e) =>
                  setFormData({ ...formData, correctProblems: e.target.value })
                }
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
              <Label className="sm:text-right">正确率</Label>
              <div className="sm:col-span-3 text-sm font-medium">
                {accuracy}%
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
              <Label htmlFor="timeMinutes" className="sm:text-right">
                耗时(分钟)
              </Label>
              <Input
                id="timeMinutes"
                type="number"
                min="1"
                className="sm:col-span-3"
                placeholder="输入耗时分钟数"
                value={formData.timeMinutes}
                onChange={(e) =>
                  setFormData({ ...formData, timeMinutes: e.target.value })
                }
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
              <Label htmlFor="notes" className="sm:text-right">
                备注
              </Label>
              <Input
                id="notes"
                className="sm:col-span-3"
                placeholder="可选备注"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" className="w-full sm:w-auto" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  保存中...
                </>
              ) : (
                "保存"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
