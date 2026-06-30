export const CATEGORIES = [
  { value: "资料分析", label: "资料分析" },
  { value: "言语理解", label: "言语理解" },
  { value: "逻辑判断", label: "逻辑判断" },
  { value: "数量关系", label: "数量关系" },
  { value: "常识判断", label: "常识判断" },
  { value: "模考大赛", label: "模考大赛" },
  { value: "时政理论", label: "时政理论" },
  { value: "其他", label: "其他" },
] as const;

export const ALL_CATEGORIES_FILTER = [
  { value: "all", label: "全部类别" },
  ...CATEGORIES,
];

export const CATEGORY_BADGE_COLORS: Record<string, string> = {
  资料分析: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  言语理解: "bg-green-500/20 text-green-400 border-green-500/30",
  逻辑判断: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  数量关系: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  常识判断: "bg-pink-500/20 text-pink-400 border-pink-500/30",
  模考大赛: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  时政理论: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  其他: "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

export const CATEGORY_CHART_COLORS: Record<string, { border: string; fill: string }> = {
  "资料分析": { border: "rgb(56, 189, 248)", fill: "rgba(56, 189, 248, 0.08)" },
  "言语理解": { border: "rgb(74, 222, 128)", fill: "rgba(74, 222, 128, 0.08)" },
  "逻辑判断": { border: "rgb(196, 133, 252)", fill: "rgba(196, 133, 252, 0.08)" },
  "数量关系": { border: "rgb(251, 146, 60)", fill: "rgba(251, 146, 60, 0.08)" },
  "常识判断": { border: "rgb(244, 114, 182)", fill: "rgba(244, 114, 182, 0.08)" },
  "模考大赛": { border: "rgb(34, 211, 238)", fill: "rgba(34, 211, 238, 0.08)" },
  "时政理论": { border: "rgb(250, 204, 21)", fill: "rgba(250, 204, 21, 0.08)" },
  "其他":     { border: "rgb(148, 163, 184)", fill: "rgba(148, 163, 184, 0.08)" },
};

export const CATEGORY_RANKING_COLORS: Record<string, string> = {
  资料分析: "bg-blue-500",
  言语理解: "bg-green-500",
  逻辑判断: "bg-purple-500",
  数量关系: "bg-orange-500",
  常识判断: "bg-pink-500",
  模考大赛: "bg-cyan-500",
  时政理论: "bg-yellow-500",
  其他: "bg-gray-500",
};
