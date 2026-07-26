import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS, CHANNEL_LABELS } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import { toast } from "sonner";

const COLORS = ["#8B4513", "#D2691E", "#3B82F6", "#22C55E", "#EF4444", "#A855F7"];

function getDefaultDates() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return {
    from: from.toISOString().split("T")[0],
    to: to.toISOString().split("T")[0],
  };
}

export default function Reports() {
  const [dates, setDates] = useState(getDefaultDates());
  const { data, isLoading } = trpc.reports.data.useQuery({ from: dates.from, to: dates.to });

  const handleExport = () => {
    if (!data) return;
    const rows = [
      ["التقرير", "عبدالله مبارك السبيعي للمخبوزات"],
      ["الفترة", `${dates.from} - ${dates.to}`],
      [""],
      ["إجمالي التذاكر", data.summary.total],
      ["محلولة", data.summary.resolved],
      ["معدل الحل", `${data.summary.resolutionRate}%`],
      ["متوسط وقت الحل (ساعة)", data.summary.avgResolutionHours],
      [""],
      ["التوزيع حسب الحالة"],
      ...data.byStatus.map((r) => [STATUS_LABELS[r.status] || r.status, r.cnt]),
      [""],
      ["التوزيع حسب النوع"],
      ...data.byCategory.map((r) => [CATEGORY_LABELS[r.category] || r.category, r.cnt]),
      [""],
      ["التوزيع حسب القناة"],
      ...data.byChannel.map((r) => [CHANNEL_LABELS[r.channel] || r.channel, r.cnt]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `تقرير_السبيعي_${dates.from}_${dates.to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير التقرير بنجاح");
  };

  const statusData = data?.byStatus.map((r) => ({
    name: STATUS_LABELS[r.status] || r.status,
    value: Number(r.cnt),
  })) ?? [];

  const categoryData = data?.byCategory.map((r) => ({
    name: CATEGORY_LABELS[r.category] || r.category,
    value: Number(r.cnt),
  })) ?? [];

  const channelData = data?.byChannel.map((r) => ({
    name: CHANNEL_LABELS[r.channel] || r.channel,
    value: Number(r.cnt),
  })) ?? [];

  const priorityData = data?.byPriority.map((r) => ({
    name: PRIORITY_LABELS[r.priority] || r.priority,
    value: Number(r.cnt),
  })) ?? [];

  const dailyData = data?.daily.map((r) => ({
    date: new Date(r.date).toLocaleDateString("ar-SA", { month: "short", day: "numeric" }),
    تذاكر: Number(r.cnt),
  })) ?? [];

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-foreground">التقارير التحليلية</h1>
            <p className="text-muted-foreground text-sm mt-1">تحليل شامل لأداء خدمة العملاء</p>
          </div>
          <button
            onClick={handleExport}
            disabled={!data}
            className="bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all active:scale-95 shadow-md disabled:opacity-50"
          >
            📥 تصدير CSV
          </button>
        </div>

        {/* Date Filter */}
        <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-foreground">من:</label>
              <input
                type="date"
                value={dates.from}
                onChange={(e) => setDates((p) => ({ ...p, from: e.target.value }))}
                className="border border-input rounded-xl px-4 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                dir="ltr"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-foreground">إلى:</label>
              <input
                type="date"
                value={dates.to}
                onChange={(e) => setDates((p) => ({ ...p, to: e.target.value }))}
                className="border border-input rounded-xl px-4 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                dir="ltr"
              />
            </div>
            <div className="flex gap-2">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    const to = new Date();
                    const from = new Date();
                    from.setDate(from.getDate() - d);
                    setDates({ from: from.toISOString().split("T")[0], to: to.toISOString().split("T")[0] });
                  }}
                  className="text-xs bg-muted text-muted-foreground px-3 py-1.5 rounded-lg hover:bg-primary/10 hover:text-primary transition-all"
                >
                  آخر {d} يوم
                </button>
              ))}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-card border border-border rounded-2xl p-5 animate-pulse">
                <div className="h-8 bg-muted rounded w-1/2 mb-2" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { icon: "🎫", label: "إجمالي التذاكر", value: data?.summary.total ?? 0, color: "bg-blue-50" },
                { icon: "✅", label: "محلولة", value: data?.summary.resolved ?? 0, color: "bg-green-50" },
                { icon: "📊", label: "معدل الحل", value: `${data?.summary.resolutionRate ?? 0}٪`, color: "bg-amber-50" },
                { icon: "⏱️", label: "متوسط وقت الحل", value: `${data?.summary.avgResolutionHours ?? 0}س`, color: "bg-purple-50" },
              ].map((k, i) => (
                <div key={i} className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-3 ${k.color}`}>{k.icon}</div>
                  <div className="text-3xl font-black text-foreground mb-1">{k.value}</div>
                  <div className="text-sm font-semibold text-muted-foreground">{k.label}</div>
                </div>
              ))}
            </div>

            {/* Daily Trend */}
            {dailyData.length > 0 && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <h3 className="font-bold text-foreground mb-4">الاتجاه اليومي للتذاكر</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="date" tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                    <YAxis tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                    <Line type="monotone" dataKey="تذاكر" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <h3 className="font-bold text-foreground mb-4">التوزيع حسب الحالة</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                      {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                    <Legend formatter={(v) => <span style={{ fontFamily: "Cairo, sans-serif", fontSize: "11px" }}>{v}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <h3 className="font-bold text-foreground mb-4">التوزيع حسب النوع</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={categoryData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis type="number" tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={80} tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                    <Bar dataKey="value" fill="var(--primary)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <h3 className="font-bold text-foreground mb-4">مصادر الطلبات</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={channelData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                    <YAxis tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                    <Bar dataKey="value" fill="#D2691E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <h3 className="font-bold text-foreground mb-4">توزيع الأولويات</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={priorityData} cx="50%" cy="50%" outerRadius={80} paddingAngle={3} dataKey="value">
                      <Cell fill="#EF4444" />
                      <Cell fill="#F97316" />
                      <Cell fill="#EAB308" />
                      <Cell fill="#22C55E" />
                    </Pie>
                    <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                    <Legend formatter={(v) => <span style={{ fontFamily: "Cairo, sans-serif", fontSize: "11px" }}>{v}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
