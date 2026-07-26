import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import {
  STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS, CHANNEL_LABELS,
  STATUS_COLORS, PRIORITY_COLORS, formatDate, getSlaStatus,
} from "@/lib/utils";
import { toast } from "sonner";

const statusOptions = [
  { value: "new", label: "جديدة" },
  { value: "open", label: "مفتوحة" },
  { value: "in_progress", label: "قيد المعالجة" },
  { value: "resolved", label: "محلولة" },
  { value: "closed", label: "مغلقة" },
];

export default function TicketDetail({ id }: { id: string }) {
  const [, navigate] = useLocation();
  const ticketId = parseInt(id);
  const [comment, setComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const utils = trpc.useUtils();
  const { data: employees } = trpc.employees.list.useQuery(undefined);

  const { data: ticket, isLoading } = trpc.tickets.byId.useQuery({ id: ticketId });
  const updateTicket = trpc.tickets.update.useMutation({
    onSuccess: () => { utils.tickets.byId.invalidate({ id: ticketId }); toast.success("تم تحديث التذكرة"); },
  });
  const addComment = trpc.tickets.addComment.useMutation({
    onSuccess: () => { utils.tickets.byId.invalidate({ id: ticketId }); setComment(""); toast.success("تم إضافة التعليق"); },
  });
  const classifyTicket = trpc.ai.classifyTicket.useMutation({
    onSuccess: (data) => {
      if (data) toast.success(`التصنيف الذكي: ${data.summary}`);
    },
  });

  if (isLoading) return (
    <AppLayout>
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-muted rounded w-1/3" />
        <div className="h-40 bg-muted rounded-2xl" />
      </div>
    </AppLayout>
  );

  if (!ticket) return (
    <AppLayout>
      <div className="text-center py-20 text-muted-foreground">
        <div className="text-5xl mb-4">❌</div>
        <div>التذكرة غير موجودة</div>
      </div>
    </AppLayout>
  );

  const sla = getSlaStatus(ticket.slaDeadline, ticket.slaBreached);

  return (
    <AppLayout>
      <div className="space-y-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/tickets")} className="p-2 rounded-xl hover:bg-accent transition-colors">
            ←
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-1 rounded-lg">
                {ticket.ticketNumber}
              </span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_COLORS[ticket.status]}`}>
                {STATUS_LABELS[ticket.status]}
              </span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${PRIORITY_COLORS[ticket.priority]}`}>
                {PRIORITY_LABELS[ticket.priority]}
              </span>
            </div>
            <h1 className="text-xl font-black text-foreground mt-1">{ticket.title}</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-5">
            {/* Description */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-foreground mb-3">تفاصيل الطلب</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {ticket.description || "لا يوجد وصف"}
              </p>
              {ticket.attachmentUrl && (
                <div className="mt-4">
                  <div className="text-xs font-bold text-muted-foreground mb-2">📷 الصورة المرفقة</div>
                  <img
                    src={ticket.attachmentUrl}
                    alt="مرفق التذكرة"
                    className="max-h-64 rounded-xl border border-border object-contain cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => window.open(ticket.attachmentUrl!, "_blank")}
                  />
                </div>
              )}
              {ticket.aiSuggestedReply && (
                <div className="mt-4 p-4 bg-primary/5 border border-primary/20 rounded-xl">
                  <div className="text-xs font-bold text-primary mb-2">🤖 رد مقترح من المساعد الذكي</div>
                  <p className="text-sm text-foreground">{ticket.aiSuggestedReply}</p>
                </div>
              )}
            </div>

            {/* Comments */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-foreground mb-4">
                سجل التفاعلات ({ticket.comments?.length ?? 0})
              </h3>
              <div className="space-y-4 mb-5">
                {ticket.comments?.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground text-sm">لا توجد تعليقات بعد</div>
                )}
                {ticket.comments?.map((c) => (
                  <div key={c.id} className={`flex gap-3 ${c.isInternal ? "opacity-70" : ""}`}>
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm shrink-0">
                      {c.isAiGenerated ? "🤖" : "👤"}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-foreground">
                          {c.authorName || (c.isAiGenerated ? "المساعد الذكي" : "مجهول")}
                        </span>
                        {c.isInternal && (
                          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">داخلي</span>
                        )}
                        <span className="text-xs text-muted-foreground">{formatDate(c.createdAt)}</span>
                      </div>
                      <div className="bg-muted/50 rounded-xl p-3 text-sm text-foreground">{c.content}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add comment */}
              <div className="border-t border-border pt-4">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="اكتب تعليقاً أو رداً..."
                  rows={3}
                  className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none mb-3"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                      className="rounded"
                    />
                    ملاحظة داخلية
                  </label>
                  <button
                    onClick={() => {
                      if (!comment.trim()) return;
                      addComment.mutate({ ticketId, content: comment, isInternal, authorName: "فريق الدعم" });
                    }}
                    disabled={addComment.isPending || !comment.trim()}
                    className="bg-primary text-primary-foreground px-5 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {addComment.isPending ? "جاري الإرسال..." : "إرسال"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar info */}
          <div className="space-y-4">
            {/* Status update */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-foreground mb-3">تحديث الحالة</h3>
              <select
                value={ticket.status}
                onChange={(e) => updateTicket.mutate({ id: ticketId, status: e.target.value as any })}
                className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all mb-3"
              >
                {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button
                onClick={() => classifyTicket.mutate({ title: ticket.title, description: ticket.description ?? "" })}
                disabled={classifyTicket.isPending}
                className="w-full bg-primary/10 text-primary border border-primary/20 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/20 transition-all active:scale-95 disabled:opacity-50"
              >
                {classifyTicket.isPending ? "جاري التحليل..." : "🤖 تصنيف ذكي"}
              </button>
            </div>

            {/* Ticket info */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="font-bold text-foreground mb-3">معلومات التذكرة</h3>
              <InfoRow label="النوع" value={CATEGORY_LABELS[ticket.category]} />
              <InfoRow label="القناة" value={CHANNEL_LABELS[ticket.channel]} />
              {(ticket as any).department && <InfoRow label="القسم المختص" value={(ticket as any).department.name} />}
              {(ticket as any).branchName && <InfoRow label="الفرع" value={(ticket as any).branchName} />}
              {!(ticket as any).branchName && (ticket as any).branch && <InfoRow label="الفرع" value={(ticket as any).branch.name} />}
              <InfoRow label="تاريخ الإنشاء" value={formatDate(ticket.createdAt)} />
              {ticket.resolvedAt && <InfoRow label="تاريخ الحل" value={formatDate(ticket.resolvedAt)} />}
            </div>

            {/* SLA */}
            {ticket.slaDeadline && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <h3 className="font-bold text-foreground mb-3">مستوى الخدمة (SLA)</h3>
                <div className={`text-sm font-semibold ${sla.color} mb-2`}>⏱ {sla.label}</div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${sla.percentage > 80 ? "bg-red-500" : sla.percentage > 50 ? "bg-orange-500" : "bg-green-500"}`}
                    style={{ width: `${sla.percentage}%` }}
                  />
                </div>
                <div className="text-xs text-muted-foreground mt-2">
                  الموعد النهائي: {formatDate(ticket.slaDeadline)}
                </div>
              </div>
            )}

            {/* Customer */}
            {ticket.customer && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <h3 className="font-bold text-foreground mb-3">معلومات العميل</h3>
                <InfoRow label="الاسم" value={ticket.customer.name} />
                {ticket.customer.phone && <InfoRow label="الجوال" value={ticket.customer.phone} />}
                {ticket.customer.email && <InfoRow label="البريد" value={ticket.customer.email} />}
                {ticket.customer.company && <InfoRow label="الشركة" value={ticket.customer.company} />}
              </div>
            )}

            {/* Assign Employee */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-foreground mb-3">تعيين موظف</h3>
              <select
                value={(ticket as any).assignedEmployeeId ?? ""}
                onChange={(e) => {
                  const empId = e.target.value ? Number(e.target.value) : null;
                  const empName = empId
                    ? employees?.find((em) => em.id === empId)?.name ?? null
                    : null;
                  updateTicket.mutate({ id: ticketId, assignedEmployeeId: empId, assignedEmployeeName: empName });
                }}
                className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              >
                <option value="">-- بدون تعيين --</option>
                {employees?.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}{emp.role ? ` (${emp.role})` : ""}
                  </option>
                ))}
              </select>
              {(ticket as any).assignedEmployeeName && (
                <div className="mt-2 flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-xl px-3 py-2">
                  <span>✅</span>
                  <span className="font-semibold">{(ticket as any).assignedEmployeeName}</span>
                </div>
              )}
            </div>

            {/* Satisfaction */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-foreground mb-3">تقييم العميل</h3>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((r) => (
                  <button
                    key={r}
                    onClick={() => updateTicket.mutate({ id: ticketId, satisfactionRating: r })}
                    className={`text-2xl transition-transform hover:scale-110 ${ticket.satisfactionRating && ticket.satisfactionRating >= r ? "opacity-100" : "opacity-30"}`}
                  >
                    ⭐
                  </button>
                ))}
              </div>
              {ticket.satisfactionRating && (
                <div className="text-sm text-muted-foreground mt-2">{ticket.satisfactionRating}/5</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="text-xs text-muted-foreground shrink-0">{label}</span>
      <span className="text-xs font-medium text-foreground text-left">{value}</span>
    </div>
  );
}
