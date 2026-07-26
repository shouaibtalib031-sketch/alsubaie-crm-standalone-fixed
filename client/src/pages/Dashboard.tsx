import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS, CHANNEL_LABELS, STATUS_COLORS, PRIORITY_COLORS, timeAgo } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

const CHART_COLORS = ["#8B4513", "#D2691E", "#3B82F6", "#22C55E", "#EF4444"];

const KPICard = ({ icon, label, value, sub, color }: { icon: string; label: string; value: string | number; sub?: string; color?: string }) => (
  <div className="bg-card border border-border rounded-2xl p-5 shadow-sm card-hover">
    <div className="flex items-start justify-between mb-3">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${color || "bg-primary/10"}`}>
        {icon}
      </div>
    </div>
    <div className="text-3xl font-black text-foreground mb-1">{value}</div>
    <div className="text-sm font-semibold text-foreground">{label}</div>
    {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
  </div>
);

export default function Dashboard() {
  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();
  const { data: tickets } = trpc.tickets.list.useQuery({ status: "new" });

  if (isLoading) return (
    <AppLayout>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-card border border-border rounded-2xl p-5 animate-pulse">
            <div className="w-12 h-12 bg-muted rounded-xl mb-3" />
            <div className="h-8 bg-muted rounded w-1/2 mb-2" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </div>
        ))}
      </div>
    </AppLayout>
  );

  const categoryData = stats?.byCategory?.map((c) => ({
    name: CATEGORY_LABELS[c.category] || c.category,
    value: Number(c.cnt),
  })) ?? [];

  const channelData = stats?.byChannel?.map((c) => ({
    name: CHANNEL_LABELS[c.channel] || c.channel,
    value: Number(c.cnt),
  })) ?? [];

  const priorityData = stats?.byPriority?.map((p) => ({
    name: PRIORITY_LABELS[p.priority] || p.priority,
    value: Number(p.cnt),
  })) ?? [];

  const statusData = [
    { name: "جديدة", value: Number(stats?.new ?? 0) },
    { name: "مفتوحة", value: Number(stats?.open ?? 0) },
    { name: "قيد المعالجة", value: Number(stats?.inProgress ?? 0) },
    { name: "محلولة", value: Number(stats?.resolved ?? 0) },
    { name: "مغلقة", value: Number(stats?.closed ?? 0) },
  ];

  const total = Number(stats?.total ?? 0);
  const resolved = Number(stats?.resolved ?? 0) + Number(stats?.closed ?? 0);
  const resolutionRate = total > 0 ? Math.round(resolved / total * 100) : 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Page title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground">لوحة التحكم</h1>
            <p className="text-muted-foreground text-sm mt-1">نظرة شاملة على أداء خدمة العملاء</p>
          </div>
          <Link href="/tickets/new">
            <button className="bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all active:scale-95 shadow-md">
              + تذكرة جديدة
            </button>
          </Link>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard icon="🎫" label="إجمالي التذاكر" value={total} sub="جميع الوقت" color="bg-blue-50" />
          <KPICard icon="🔴" label="تذاكر جديدة" value={Number(stats?.new ?? 0)} sub="تحتاج معالجة" color="bg-red-50" />
          <KPICard icon="✅" label="معدل الحل" value={`${resolutionRate}٪`} sub={`${resolved} تذكرة محلولة`} color="bg-green-50" />
          <KPICard icon="⏱️" label="متوسط وقت الحل" value={`${stats?.avgResolutionHours ?? 0}س`} sub="ساعة في المتوسط" color="bg-amber-50" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard icon="📂" label="مفتوحة" value={Number(stats?.open ?? 0)} color="bg-cyan-50" />
          <KPICard icon="🔄" label="قيد المعالجة" value={Number(stats?.inProgress ?? 0)} color="bg-amber-50" />
          <KPICard icon="🚨" label="تجاوز SLA" value={Number(stats?.slaBreached ?? 0)} color="bg-red-50" />
          <KPICard icon="👥" label="إجمالي العملاء" value={Number(stats?.totalCustomers ?? 0)} color="bg-purple-50" />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status Distribution */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-foreground mb-4">توزيع حالات التذاكر</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {statusData.map((_, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                <Legend formatter={(v) => <span style={{ fontFamily: "Cairo, sans-serif", fontSize: "12px" }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Category Distribution */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-foreground mb-4">توزيع أنواع الطلبات</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={categoryData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={80} tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                <Bar dataKey="value" fill="var(--primary)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Channel Distribution */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-foreground mb-4">مصادر الطلبات</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={channelData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                <YAxis tick={{ fontFamily: "Cairo, sans-serif", fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                <Bar dataKey="value" fill="#D2691E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Priority Distribution */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-foreground mb-4">توزيع الأولويات</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={priorityData} cx="50%" cy="50%" outerRadius={85} paddingAngle={3} dataKey="value">
                  <Cell fill="#EF4444" />
                  <Cell fill="#F97316" />
                  <Cell fill="#EAB308" />
                  <Cell fill="#22C55E" />
                </Pie>
                <Tooltip formatter={(v) => [`${v} تذكرة`, ""]} />
                <Legend formatter={(v) => <span style={{ fontFamily: "Cairo, sans-serif", fontSize: "12px" }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Tickets */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground">آخر التذاكر</h3>
            <Link href="/tickets">
              <button className="text-sm text-primary font-semibold hover:underline">عرض الكل ←</button>
            </Link>
          </div>
          <div className="space-y-3">
            {stats?.recentTickets?.slice(0, 6).map((t) => (
              <Link key={t.id} href={`/tickets/${t.id}`}>
                <div className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded-lg w-28 text-center shrink-0">
                      {t.ticketNumber}
                    </span>
                    <span className="text-sm font-medium text-foreground truncate max-w-xs">{t.title}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${STATUS_COLORS[t.status]}`}>
                      {STATUS_LABELS[t.status]}
                    </span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${PRIORITY_COLORS[t.priority]}`}>
                      {PRIORITY_LABELS[t.priority]}
                    </span>
                    <span className="text-xs text-muted-foreground hidden sm:block">{timeAgo(t.createdAt)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
