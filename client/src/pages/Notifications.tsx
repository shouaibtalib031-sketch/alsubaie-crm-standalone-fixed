import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { timeAgo } from "@/lib/utils";
import { toast } from "sonner";

const TYPE_ICONS: Record<string, string> = {
  new_ticket: "🎫",
  sla_warning: "⚠️",
  sla_breach: "🚨",
  status_change: "🔄",
  system: "⚙️",
};

const TYPE_LABELS: Record<string, string> = {
  new_ticket: "تذكرة جديدة",
  sla_warning: "تحذير SLA",
  sla_breach: "تجاوز SLA",
  status_change: "تحديث حالة",
  system: "نظام",
};

const TYPE_COLORS: Record<string, string> = {
  new_ticket: "bg-blue-50 border-blue-200",
  sla_warning: "bg-orange-50 border-orange-200",
  sla_breach: "bg-red-50 border-red-200",
  status_change: "bg-green-50 border-green-200",
  system: "bg-gray-50 border-gray-200",
};

export default function Notifications() {
  const utils = trpc.useUtils();
  const { data: notifications, isLoading } = trpc.notifications.list.useQuery();
  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => utils.notifications.list.invalidate(),
  });
  const markAllRead = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => { utils.notifications.list.invalidate(); toast.success("تم تعيين جميع الإشعارات كمقروءة"); },
  });

  const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;

  return (
    <AppLayout>
      <div className="space-y-6 max-w-2xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground">الإشعارات</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {unreadCount > 0 ? `${unreadCount} إشعار غير مقروء` : "جميع الإشعارات مقروءة"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="text-sm text-primary font-semibold hover:underline disabled:opacity-50"
            >
              تعيين الكل كمقروء
            </button>
          )}
        </div>

        {/* Notifications List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card border border-border rounded-2xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-2" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : notifications?.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <div className="text-5xl mb-4">🔔</div>
            <div className="text-lg font-semibold">لا توجد إشعارات</div>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications?.map((n) => (
              <div
                key={n.id}
                className={`border rounded-2xl p-4 transition-all cursor-pointer ${TYPE_COLORS[n.type] || "bg-card border-border"} ${!n.isRead ? "shadow-sm" : "opacity-70"}`}
                onClick={() => { if (!n.isRead) markRead.mutate({ id: n.id }); }}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl shrink-0">{TYPE_ICONS[n.type] || "🔔"}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{n.title}</span>
                        {!n.isRead && (
                          <span className="w-2 h-2 bg-primary rounded-full shrink-0" />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">{timeAgo(n.createdAt)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{n.message}</p>
                    {n.ticketId && (
                      <Link href={`/tickets/${n.ticketId}`}>
                        <button className="text-xs text-primary font-semibold mt-2 hover:underline">
                          عرض التذكرة ←
                        </button>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
