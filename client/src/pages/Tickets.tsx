import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import {
  STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS, CHANNEL_LABELS,
  STATUS_COLORS, PRIORITY_COLORS, timeAgo, getSlaStatus,
} from "@/lib/utils";

const statusOptions = [
  { value: "", label: "جميع الحالات" },
  { value: "new", label: "جديدة" },
  { value: "open", label: "مفتوحة" },
  { value: "in_progress", label: "قيد المعالجة" },
  { value: "resolved", label: "محلولة" },
  { value: "closed", label: "مغلقة" },
];

const priorityOptions = [
  { value: "", label: "جميع الأولويات" },
  { value: "urgent", label: "عاجل" },
  { value: "high", label: "عالي" },
  { value: "medium", label: "متوسط" },
  { value: "low", label: "منخفض" },
];

const categoryOptions = [
  { value: "", label: "جميع الأنواع" },
  { value: "complaint", label: "شكوى" },
  { value: "request", label: "طلب" },
  { value: "inquiry", label: "استفسار" },
  { value: "suggestion", label: "اقتراح" },
];

export default function Tickets() {
  const [filters, setFilters] = useState({ status: "", priority: "", category: "", search: "" });
  const { data: tickets, isLoading, refetch } = trpc.tickets.list.useQuery(filters);

  const setFilter = (key: string, value: string) =>
    setFilters((p) => ({ ...p, [key]: value }));

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground">إدارة التذاكر</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {tickets?.length ?? 0} تذكرة إجمالاً
            </p>
          </div>
          <Link href="/tickets/new">
            <button className="bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all active:scale-95 shadow-md">
              + تذكرة جديدة
            </button>
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="🔍 بحث في التذاكر..."
              value={filters.search}
              onChange={(e) => setFilter("search", e.target.value)}
              className="border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
            <select
              value={filters.status}
              onChange={(e) => setFilter("status", e.target.value)}
              className="border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            >
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={filters.priority}
              onChange={(e) => setFilter("priority", e.target.value)}
              className="border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            >
              {priorityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={filters.category}
              onChange={(e) => setFilter("category", e.target.value)}
              className="border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            >
              {categoryOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        {/* Tickets List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-card border border-border rounded-2xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-3" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : tickets?.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <div className="text-5xl mb-4">🎫</div>
            <div className="text-lg font-semibold">لا توجد تذاكر</div>
            <div className="text-sm mt-2">ابدأ بإنشاء تذكرة جديدة</div>
          </div>
        ) : (
          <div className="space-y-3">
            {tickets?.map((ticket) => {
              const sla = getSlaStatus(ticket.slaDeadline, ticket.slaBreached);
              return (
                <Link key={ticket.id} href={`/tickets/${ticket.id}`}>
                  <div className="bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:shadow-md transition-all cursor-pointer card-hover">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded-lg">
                            {ticket.ticketNumber}
                          </span>
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_COLORS[ticket.status]}`}>
                            {STATUS_LABELS[ticket.status]}
                          </span>
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${PRIORITY_COLORS[ticket.priority]}`}>
                            {PRIORITY_LABELS[ticket.priority]}
                          </span>
                          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-lg">
                            {CATEGORY_LABELS[ticket.category]}
                          </span>
                        </div>
                        <h3 className="font-bold text-foreground text-base mb-1 truncate">{ticket.title}</h3>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                          {(ticket as any).customer && (
                            <span>👤 {(ticket as any).customer.name}</span>
                          )}
                          <span>{CHANNEL_LABELS[ticket.channel]}</span>
                          <span>{timeAgo(ticket.createdAt)}</span>
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        {ticket.slaDeadline && (
                          <div className={`text-xs font-medium ${sla.color}`}>
                            ⏱ {sla.label}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
