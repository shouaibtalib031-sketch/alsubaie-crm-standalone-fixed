import { useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", icon: "📊", label: "لوحة التحكم" },
  { href: "/tickets", icon: "🎫", label: "التذاكر" },
  { href: "/customers", icon: "👥", label: "العملاء" },
  { href: "/reports", icon: "📈", label: "التقارير" },
  { href: "/ai-assistant", icon: "🤖", label: "المساعد الذكي" },
  { href: "/sla", icon: "⏱️", label: "إدارة SLA" },
  { href: "/departments", icon: "🏢", label: "إدارة الأقسام" },
  { href: "/employees", icon: "👤", label: "إدارة الموظفين" },
  { href: "/employee-notifications", icon: "🔔", label: "إشعارات الموظفين" },
  { href: "/whatsapp", icon: "💬", label: "واتساب" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { data: notifications } = trpc.notifications.list.useQuery({ unreadOnly: true });
  const unreadCount = notifications?.length ?? 0;

  return (
    <div className="min-h-screen flex bg-background" dir="rtl">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 right-0 h-full w-64 z-50 transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto",
          sidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        )}
        style={{ background: "var(--sidebar)" }}
      >
        {/* Logo */}
        <div className="p-5 border-b border-sidebar-border">
          <Link href="/" onClick={() => setSidebarOpen(false)}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-sidebar-primary rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-md">
                🍞
              </div>
              <div>
                <div className="font-bold text-sm text-sidebar-foreground leading-tight">عبدالله مبارك السبيعي</div>
                <div className="text-xs text-sidebar-foreground/60">للمخبوزات</div>
              </div>
            </div>
          </Link>
        </div>

        {/* Nav */}
        <nav className="p-3 space-y-1 flex-1">
          {navItems.map((item) => {
            const isActive = location === item.href || location.startsWith(item.href + "/");
            return (
              <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all cursor-pointer",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  )}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-4 border-t border-sidebar-border mt-auto">
          <Link href="/">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-all cursor-pointer">
              <span>🏠</span>
              <span>الصفحة الرئيسية</span>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-accent transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="text-sm text-muted-foreground hidden sm:block">
              منصة <span className="font-semibold text-foreground">عبدالله مبارك السبيعي للمخبوزات</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/notifications">
              <button className="relative p-2 rounded-lg hover:bg-accent transition-colors">
                <span className="text-xl">🔔</span>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -left-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center font-bold">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
            </Link>
            <Link href="/tickets/new">
              <button className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-all active:scale-95 shadow-sm">
                + تذكرة جديدة
              </button>
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
