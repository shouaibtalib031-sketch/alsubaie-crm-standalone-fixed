import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";

export default function EmployeeNotifications() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const { data: employees } = trpc.employees.list.useQuery(undefined);
  const [selectedEmpId, setSelectedEmpId] = useState<number | null>(null);

  const { data: notifications, isLoading } = trpc.employees.notifications.useQuery(
    { employeeId: selectedEmpId! },
    { enabled: selectedEmpId !== null }
  );

  const { data: unreadCount } = trpc.employees.unreadCount.useQuery(
    { employeeId: selectedEmpId! },
    { enabled: selectedEmpId !== null, refetchInterval: 15000 }
  );

  const markRead = trpc.employees.markRead.useMutation({
    onSuccess: () => {
      utils.employees.notifications.invalidate({ employeeId: selectedEmpId! });
      utils.employees.unreadCount.invalidate({ employeeId: selectedEmpId! });
    },
  });

  const markAllRead = trpc.employees.markAllRead.useMutation({
    onSuccess: () => {
      utils.employees.notifications.invalidate({ employeeId: selectedEmpId! });
      utils.employees.unreadCount.invalidate({ employeeId: selectedEmpId! });
      toast.success("تم تعليم جميع الإشعارات كمقروءة");
    },
  });

  const unread = notifications?.filter((n) => !n.isRead) ?? [];
  const read = notifications?.filter((n) => n.isRead) ?? [];

  return (
    <AppLayout>
      <div className="max-w-3xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-foreground">إشعارات الموظفين</h1>
            <p className="text-muted-foreground text-sm mt-1">
              تتبع التذاكر المعيّنة لكل موظف وحالة قراءة الإشعارات
            </p>
          </div>
        </div>

        {/* Employee Selector */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm mb-5">
          <label className="block text-sm font-bold text-foreground mb-3">
            اختر الموظف لعرض إشعاراته
          </label>
          <div className="flex flex-wrap gap-2">
            {employees?.map((emp) => (
              <button
                key={emp.id}
                onClick={() => setSelectedEmpId(emp.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all border ${
                  selectedEmpId === emp.id
                    ? "brand-gradient text-white border-transparent shadow-md"
                    : "bg-background border-border text-foreground hover:bg-accent"
                }`}
              >
                <span className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center text-xs font-black text-primary">
                  {emp.name.charAt(0)}
                </span>
                {emp.name}
                {emp.role && (
                  <span className={`text-xs ${selectedEmpId === emp.id ? "text-white/70" : "text-muted-foreground"}`}>
                    ({emp.role})
                  </span>
                )}
              </button>
            ))}
            {(!employees || employees.length === 0) && (
              <p className="text-muted-foreground text-sm">لا يوجد موظفون. أضف موظفاً أولاً من صفحة إدارة الموظفين.</p>
            )}
          </div>
        </div>

        {/* Notifications Panel */}
        {selectedEmpId === null ? (
          <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-2xl">
            <div className="text-5xl mb-3">🔔</div>
            <div className="font-semibold">اختر موظفاً لعرض إشعاراته</div>
            <p className="text-sm mt-1">ستظهر هنا جميع التذاكر المعيّنة لهذا الموظف</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Stats bar */}
            <div className="flex items-center justify-between bg-card border border-border rounded-2xl px-5 py-4 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <div className="text-2xl font-black text-primary">{unreadCount ?? 0}</div>
                  <div className="text-xs text-muted-foreground">غير مقروءة</div>
                </div>
                <div className="w-px h-8 bg-border" />
                <div className="text-center">
                  <div className="text-2xl font-black text-foreground">{notifications?.length ?? 0}</div>
                  <div className="text-xs text-muted-foreground">إجمالي الإشعارات</div>
                </div>
              </div>
              {(unreadCount ?? 0) > 0 && (
                <button
                  onClick={() => markAllRead.mutate({ employeeId: selectedEmpId })}
                  disabled={markAllRead.isPending}
                  className="text-sm font-semibold text-primary hover:underline disabled:opacity-50 transition-all"
                >
                  {markAllRead.isPending ? "جاري..." : "تعليم الكل كمقروء ✓"}
                </button>
              )}
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 bg-muted rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : !notifications || notifications.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-2xl">
                <div className="text-5xl mb-3">✅</div>
                <div className="font-semibold">لا توجد إشعارات</div>
                <p className="text-sm mt-1">لم يتم تعيين أي تذكرة لهذا الموظف بعد</p>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
                {/* Unread section */}
                {unread.length > 0 && (
                  <>
                    <div className="px-5 py-3 bg-primary/5 border-b border-border">
                      <span className="text-xs font-bold text-primary uppercase tracking-wide">
                        غير مقروءة ({unread.length})
                      </span>
                    </div>
                    <div className="divide-y divide-border">
                      {unread.map((notif) => (
                        <NotifRow
                          key={notif.id}
                          notif={notif}
                          unread
                          onMarkRead={() => markRead.mutate({ id: notif.id })}
                          onNavigate={() => navigate(`/tickets/${notif.ticketId}`)}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Read section */}
                {read.length > 0 && (
                  <>
                    <div className="px-5 py-3 bg-muted/30 border-b border-border">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                        مقروءة ({read.length})
                      </span>
                    </div>
                    <div className="divide-y divide-border">
                      {read.map((notif) => (
                        <NotifRow
                          key={notif.id}
                          notif={notif}
                          unread={false}
                          onMarkRead={() => {}}
                          onNavigate={() => navigate(`/tickets/${notif.ticketId}`)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function NotifRow({
  notif,
  unread,
  onMarkRead,
  onNavigate,
}: {
  notif: { id: number; ticketNumber: string; ticketTitle: string; message: string; createdAt: Date; isRead: boolean };
  unread: boolean;
  onMarkRead: () => void;
  onNavigate: () => void;
}) {
  return (
    <div
      className={`flex items-start gap-4 px-5 py-4 transition-colors group cursor-pointer ${
        unread ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-accent/30"
      }`}
      onClick={onNavigate}
    >
      {/* Icon */}
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 mt-0.5 ${
          unread ? "brand-gradient text-white shadow-sm" : "bg-muted text-muted-foreground"
        }`}
      >
        🔔
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono bg-muted text-muted-foreground px-2 py-0.5 rounded-lg">
            {notif.ticketNumber}
          </span>
          {unread && (
            <span className="w-2 h-2 rounded-full bg-primary shrink-0" title="غير مقروء" />
          )}
        </div>
        <p className="text-sm font-semibold text-foreground mt-1 truncate">{notif.ticketTitle}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{notif.message}</p>
        <p className="text-xs text-muted-foreground mt-1">{formatDate(notif.createdAt)}</p>
      </div>

      {/* Mark read button */}
      {unread && (
        <button
          onClick={(e) => { e.stopPropagation(); onMarkRead(); }}
          className="shrink-0 text-xs text-primary font-semibold opacity-0 group-hover:opacity-100 transition-opacity hover:underline px-2 py-1 rounded-lg hover:bg-primary/10"
          title="تعليم كمقروء"
        >
          ✓ قراءة
        </button>
      )}
    </div>
  );
}
