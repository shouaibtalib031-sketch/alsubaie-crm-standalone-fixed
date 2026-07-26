import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { PRIORITY_LABELS, CATEGORY_LABELS, PRIORITY_COLORS, formatDate, getSlaStatus } from "@/lib/utils";
import { Link } from "wouter";

export default function SLAPage() {
  const { data: rules, isLoading: rulesLoading } = trpc.sla.rules.useQuery();
  const { data: tickets } = trpc.tickets.list.useQuery({ status: "open" });
  const { data: inProgress } = trpc.tickets.list.useQuery({ status: "in_progress" });
  const { data: stats } = trpc.dashboard.stats.useQuery();

  const allActive = [...(tickets ?? []), ...(inProgress ?? [])];
  const atRisk = allActive.filter((t) => {
    if (!t.slaDeadline) return false;
    const sla = getSlaStatus(t.slaDeadline, t.slaBreached);
    return sla.percentage >= 70;
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-foreground">إدارة مستوى الخدمة (SLA)</h1>
          <p className="text-muted-foreground text-sm mt-1">تتبع اتفاقيات مستوى الخدمة والمواعيد النهائية</p>
        </div>

        {/* SLA Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <div className="text-3xl font-black text-red-600 mb-1">{Number(stats?.slaBreached ?? 0)}</div>
            <div className="text-sm font-semibold text-foreground">تجاوزت SLA</div>
            <div className="text-xs text-muted-foreground mt-1">تحتاج معالجة فورية</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <div className="text-3xl font-black text-orange-500 mb-1">{atRisk.length}</div>
            <div className="text-sm font-semibold text-foreground">على وشك الانتهاء</div>
            <div className="text-xs text-muted-foreground mt-1">أكثر من 70% من الوقت مضى</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <div className="text-3xl font-black text-green-600 mb-1">{allActive.length - atRisk.length}</div>
            <div className="text-sm font-semibold text-foreground">ضمن الوقت المحدد</div>
            <div className="text-xs text-muted-foreground mt-1">في حدود SLA</div>
          </div>
        </div>

        {/* At Risk Tickets */}
        {atRisk.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
              <span className="text-orange-500">⚠️</span>
              تذاكر تحتاج انتباهاً ({atRisk.length})
            </h3>
            <div className="space-y-3">
              {atRisk.map((t) => {
                const sla = getSlaStatus(t.slaDeadline, t.slaBreached);
                return (
                  <Link key={t.id} href={`/tickets/${t.id}`}>
                    <div className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer border border-orange-200/50">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded-lg">{t.ticketNumber}</span>
                        <span className="text-sm font-medium text-foreground truncate max-w-xs">{t.title}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${PRIORITY_COLORS[t.priority]}`}>
                          {PRIORITY_LABELS[t.priority]}
                        </span>
                        <span className={`text-xs font-semibold ${sla.color}`}>{sla.label}</span>
                        <div className="w-20 bg-muted rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${sla.percentage > 80 ? "bg-red-500" : "bg-orange-500"}`}
                            style={{ width: `${sla.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* SLA Rules */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-foreground mb-4">قواعد مستوى الخدمة</h3>
          {rulesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-muted rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">الأولوية</th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">النوع</th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">وقت الاستجابة</th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">وقت الحل</th>
                    <th className="text-right py-3 px-4 font-semibold text-muted-foreground">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {rules?.map((r) => (
                    <tr key={r.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${PRIORITY_COLORS[r.priority]}`}>
                          {PRIORITY_LABELS[r.priority]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-foreground">
                        جميع الأنواع
                      </td>
                      <td className="py-3 px-4 text-foreground font-medium">{r.responseTimeHours} ساعة</td>
                      <td className="py-3 px-4 text-foreground font-medium">{r.resolutionTimeHours} ساعة</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${r.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                          {r.isActive ? "مفعّل" : "معطّل"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
