import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { formatDateShort } from "@/lib/utils";
import { toast } from "sonner";

export default function Customers() {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", company: "", notes: "" });
  const utils = trpc.useUtils();

  const { data: customers, isLoading } = trpc.customers.list.useQuery({ search: search || undefined });
  const createCustomer = trpc.customers.create.useMutation({
    onSuccess: () => {
      utils.customers.list.invalidate();
      setShowForm(false);
      setForm({ name: "", phone: "", email: "", company: "", notes: "" });
      toast.success("تم إضافة العميل بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء إضافة العميل"),
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground">إدارة العملاء</h1>
            <p className="text-muted-foreground text-sm mt-1">{customers?.length ?? 0} عميل مسجل</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all active:scale-95 shadow-md"
          >
            + عميل جديد
          </button>
        </div>

        {/* Add Customer Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-xl animate-fade-in-up">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-foreground text-lg">إضافة عميل جديد</h3>
                <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); createCustomer.mutate(form); }} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-1">الاسم *</label>
                  <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required
                    className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-1">الجوال</label>
                    <input type="tel" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} dir="ltr"
                      className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-1">البريد</label>
                    <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} dir="ltr"
                      className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-1">الشركة</label>
                  <input type="text" value={form.company} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
                    className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-1">ملاحظات</label>
                  <textarea value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} rows={2}
                    className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowForm(false)}
                    className="flex-1 border border-border text-foreground py-2.5 rounded-xl text-sm font-semibold hover:bg-accent transition-all">
                    إلغاء
                  </button>
                  <button type="submit" disabled={createCustomer.isPending}
                    className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all disabled:opacity-50">
                    {createCustomer.isPending ? "جاري الحفظ..." : "حفظ"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
          <input
            type="text"
            placeholder="🔍 بحث بالاسم أو الجوال أو البريد..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
        </div>

        {/* Customers Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card border border-border rounded-2xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-2/3 mb-3" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : customers?.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <div className="text-5xl mb-4">👥</div>
            <div className="text-lg font-semibold">لا يوجد عملاء</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {customers?.map((c) => (
              <div key={c.id} className="bg-card border border-border rounded-2xl p-5 card-hover shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 brand-gradient rounded-xl flex items-center justify-center text-white font-bold text-base">
                    {c.name.charAt(0)}
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDateShort(c.createdAt)}</span>
                </div>
                <h3 className="font-bold text-foreground mb-1">{c.name}</h3>
                {c.company && <div className="text-xs text-muted-foreground mb-2">🏢 {c.company}</div>}
                <div className="space-y-1">
                  {c.phone && <div className="text-xs text-muted-foreground">📞 {c.phone}</div>}
                  {c.email && <div className="text-xs text-muted-foreground truncate">📧 {c.email}</div>}
                </div>
                <div className="mt-3 pt-3 border-t border-border">
                  <Link href={`/tickets?customerId=${c.id}`}>
                    <button className="text-xs text-primary font-semibold hover:underline">
                      عرض التذاكر ←
                    </button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
