import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { toast } from "sonner";

type Department = {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean | null;
  createdAt: Date;
};

export default function Departments() {
  const utils = trpc.useUtils();
  const { data: departments, isLoading } = trpc.departments.list.useQuery();

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<Department | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [deleteConfirm, setDeleteConfirm] = useState<Department | null>(null);

  const createDept = trpc.departments.create.useMutation({
    onSuccess: () => {
      utils.departments.list.invalidate();
      toast.success("تم إضافة القسم بنجاح");
      closeModal();
    },
    onError: () => toast.error("حدث خطأ أثناء الإضافة"),
  });

  const updateDept = trpc.departments.update.useMutation({
    onSuccess: () => {
      utils.departments.list.invalidate();
      toast.success("تم تحديث القسم بنجاح");
      closeModal();
    },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  });

  const deleteDept = trpc.departments.delete.useMutation({
    onSuccess: () => {
      utils.departments.list.invalidate();
      toast.success("تم حذف القسم بنجاح");
      setDeleteConfirm(null);
    },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  });

  const openAdd = () => {
    setEditTarget(null);
    setForm({ name: "", description: "" });
    setShowModal(true);
  };

  const openEdit = (dept: Department) => {
    setEditTarget(dept);
    setForm({ name: dept.name, description: dept.description ?? "" });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditTarget(null);
    setForm({ name: "", description: "" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editTarget) {
      updateDept.mutate({ id: editTarget.id, name: form.name, description: form.description || undefined });
    } else {
      createDept.mutate({ name: form.name, description: form.description || undefined });
    }
  };

  const isPending = createDept.isPending || updateDept.isPending;

  return (
    <AppLayout>
      <div className="max-w-3xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-foreground">إدارة الأقسام</h1>
            <p className="text-muted-foreground text-sm mt-1">أضف وعدّل وأدر أقسام الشركة لتوجيه الطلبات بدقة</p>
          </div>
          <button
            onClick={openAdd}
            className="brand-gradient text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-primary/20 flex items-center gap-2"
          >
            <span className="text-lg leading-none">+</span>
            إضافة قسم جديد
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm text-center">
            <div className="text-3xl font-black text-primary">{departments?.length ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-1">إجمالي الأقسام</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm text-center">
            <div className="text-3xl font-black text-green-600">{departments?.filter((d) => d.isActive).length ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-1">أقسام نشطة</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm text-center col-span-2 sm:col-span-1">
            <div className="text-3xl font-black text-amber-600">
              {departments?.filter((d) => d.description).length ?? 0}
            </div>
            <div className="text-xs text-muted-foreground mt-1">لديها وصف</div>
          </div>
        </div>

        {/* Departments List */}
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />
              ))}
            </div>
          ) : !departments || departments.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <div className="text-5xl mb-3">🏢</div>
              <div className="font-semibold">لا توجد أقسام بعد</div>
              <p className="text-sm mt-1">ابدأ بإضافة أول قسم لشركتك</p>
              <button
                onClick={openAdd}
                className="mt-4 brand-gradient text-white px-5 py-2 rounded-xl text-sm font-bold hover:opacity-90 transition-all"
              >
                + إضافة قسم
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {departments.map((dept, idx) => (
                <div
                  key={dept.id}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-accent/30 transition-colors group"
                >
                  {/* Icon */}
                  <div className="w-10 h-10 rounded-xl brand-gradient flex items-center justify-center text-white font-black text-base shrink-0 shadow-sm">
                    {idx + 1}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-foreground text-base">{dept.name}</div>
                    {dept.description && (
                      <div className="text-sm text-muted-foreground mt-0.5 truncate">{dept.description}</div>
                    )}
                  </div>

                  {/* Status badge */}
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                    dept.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                  }`}>
                    {dept.isActive ? "نشط" : "معطّل"}
                  </span>

                  {/* Actions */}
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEdit(dept)}
                      className="p-2 rounded-lg hover:bg-primary/10 text-primary transition-colors text-sm font-medium"
                      title="تعديل"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(dept)}
                      className="p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors text-sm font-medium"
                      title="حذف"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-black text-foreground">
                {editTarget ? "تعديل القسم" : "إضافة قسم جديد"}
              </h2>
              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">
                  اسم القسم <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="مثال: قسم التشغيل"
                  required
                  autoFocus
                  className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">
                  وصف القسم <span className="text-muted-foreground font-normal">(اختياري)</span>
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="اكتب وصفاً مختصراً لمهام هذا القسم..."
                  rows={3}
                  className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={isPending || !form.name.trim()}
                  className="flex-1 brand-gradient text-white py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-95 disabled:opacity-60"
                >
                  {isPending ? "جاري الحفظ..." : editTarget ? "حفظ التعديلات" : "إضافة القسم"}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-3 rounded-xl border border-border text-sm font-semibold hover:bg-accent transition-all"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center mb-5">
              <div className="text-5xl mb-3">⚠️</div>
              <h2 className="text-lg font-black text-foreground">تأكيد الحذف</h2>
              <p className="text-sm text-muted-foreground mt-2">
                هل أنت متأكد من حذف قسم{" "}
                <span className="font-bold text-foreground">"{deleteConfirm.name}"</span>؟
                <br />
                <span className="text-xs">لن يُحذف نهائياً بل سيُعطَّل فقط.</span>
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => deleteDept.mutate({ id: deleteConfirm.id })}
                disabled={deleteDept.isPending}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-bold text-sm transition-all active:scale-95 disabled:opacity-60"
              >
                {deleteDept.isPending ? "جاري الحذف..." : "نعم، احذف"}
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 border border-border py-3 rounded-xl font-semibold text-sm hover:bg-accent transition-all"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
