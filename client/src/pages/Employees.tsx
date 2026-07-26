import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { toast } from "sonner";

// مكون صغير لعرض عداد إشعارات الموظف غير المقروءة
function EmployeeUnreadBadge({ employeeId }: { employeeId: number }) {
  const { data: count } = trpc.employees.unreadCount.useQuery(
    { employeeId },
    { refetchInterval: 20000 }
  );
  if (!count || count === 0) return null;
  return (
    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-black shadow-sm" title="إشعارات غير مقروءة">
      {count > 9 ? "9+" : count}
    </span>
  );
}

type Employee = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  role: string | null;
  departmentId: number | null;
  isActive: boolean | null;
  createdAt: Date;
};

type Department = {
  id: number;
  name: string;
};

const ROLES = [
  "مدير قسم",
  "موظف خدمة عملاء",
  "مشرف تشغيل",
  "موظف مبيعات",
  "موظف جودة",
  "موظف مالي",
  "سائق / توصيل",
  "أخرى",
];

export default function Employees() {
  const utils = trpc.useUtils();
  const { data: employees, isLoading } = trpc.employees.list.useQuery(undefined);
  const { data: departments } = trpc.departments.list.useQuery();

  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<Employee | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Employee | null>(null);
  const [filterDept, setFilterDept] = useState<number | "all">("all");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    role: "",
    departmentId: "" as string | number,
  });

  const createEmp = trpc.employees.create.useMutation({
    onSuccess: () => { utils.employees.list.invalidate(); toast.success("تم إضافة الموظف بنجاح"); closeModal(); },
    onError: () => toast.error("حدث خطأ أثناء الإضافة"),
  });

  const updateEmp = trpc.employees.update.useMutation({
    onSuccess: () => { utils.employees.list.invalidate(); toast.success("تم تحديث بيانات الموظف"); closeModal(); },
    onError: () => toast.error("حدث خطأ أثناء التحديث"),
  });

  const deleteEmp = trpc.employees.delete.useMutation({
    onSuccess: () => { utils.employees.list.invalidate(); toast.success("تم حذف الموظف"); setDeleteConfirm(null); },
    onError: () => toast.error("حدث خطأ أثناء الحذف"),
  });

  const openAdd = () => {
    setEditTarget(null);
    setForm({ name: "", phone: "", email: "", role: "", departmentId: "" });
    setShowModal(true);
  };

  const openEdit = (emp: Employee) => {
    setEditTarget(emp);
    setForm({
      name: emp.name,
      phone: emp.phone ?? "",
      email: emp.email ?? "",
      role: emp.role ?? "",
      departmentId: emp.departmentId ?? "",
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditTarget(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      phone: form.phone || undefined,
      email: form.email || undefined,
      role: form.role || undefined,
      departmentId: form.departmentId !== "" ? Number(form.departmentId) : undefined,
    };
    if (editTarget) {
      updateEmp.mutate({ id: editTarget.id, ...payload });
    } else {
      createEmp.mutate(payload);
    }
  };

  const getDeptName = (id: number | null) => {
    if (!id) return null;
    return departments?.find((d) => d.id === id)?.name ?? null;
  };

  const filtered = employees?.filter((e) =>
    filterDept === "all" ? true : e.departmentId === filterDept
  );

  const isPending = createEmp.isPending || updateEmp.isPending;

  return (
    <AppLayout>
      <div className="max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-foreground">إدارة الموظفين</h1>
            <p className="text-muted-foreground text-sm mt-1">أضف وعدّل الموظفين واربطهم بأقسامهم لتعيين التذاكر</p>
          </div>
          <button
            onClick={openAdd}
            className="brand-gradient text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-primary/20 flex items-center gap-2"
          >
            <span className="text-lg leading-none">+</span>
            إضافة موظف
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm text-center">
            <div className="text-3xl font-black text-primary">{employees?.length ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-1">إجمالي الموظفين</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm text-center">
            <div className="text-3xl font-black text-green-600">{employees?.filter((e) => e.isActive).length ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-1">موظفون نشطون</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm text-center">
            <div className="text-3xl font-black text-blue-600">{departments?.length ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-1">أقسام</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm text-center">
            <div className="text-3xl font-black text-amber-600">
              {employees?.filter((e) => e.departmentId).length ?? 0}
            </div>
            <div className="text-xs text-muted-foreground mt-1">مرتبطون بقسم</div>
          </div>
        </div>

        {/* Filter by department */}
        <div className="flex gap-2 mb-4 flex-wrap">
          <button
            onClick={() => setFilterDept("all")}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
              filterDept === "all"
                ? "brand-gradient text-white shadow"
                : "bg-card border border-border text-muted-foreground hover:bg-accent"
            }`}
          >
            الكل
          </button>
          {departments?.map((dept) => (
            <button
              key={dept.id}
              onClick={() => setFilterDept(dept.id)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                filterDept === dept.id
                  ? "brand-gradient text-white shadow"
                  : "bg-card border border-border text-muted-foreground hover:bg-accent"
              }`}
            >
              {dept.name}
            </button>
          ))}
        </div>

        {/* Employees List */}
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
              ))}
            </div>
          ) : !filtered || filtered.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <div className="text-5xl mb-3">👤</div>
              <div className="font-semibold">لا يوجد موظفون</div>
              <p className="text-sm mt-1">ابدأ بإضافة أول موظف في الشركة</p>
              <button
                onClick={openAdd}
                className="mt-4 brand-gradient text-white px-5 py-2 rounded-xl text-sm font-bold hover:opacity-90 transition-all"
              >
                + إضافة موظف
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((emp) => {
                const deptName = getDeptName(emp.departmentId);
                const initials = emp.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
                return (
                  <div
                    key={emp.id}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-accent/30 transition-colors group"
                  >
                    {/* Avatar */}
                    <div className="w-11 h-11 rounded-xl brand-gradient flex items-center justify-center text-white font-black text-sm shrink-0 shadow-sm">
                      {initials}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-foreground">{emp.name}</span>
                        {emp.role && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                            {emp.role}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        {deptName && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            🏢 {deptName}
                          </span>
                        )}
                        {emp.phone && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            📞 {emp.phone}
                          </span>
                        )}
                        {emp.email && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1 truncate max-w-[180px]">
                            ✉️ {emp.email}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Notification badge */}
                    <EmployeeUnreadBadge employeeId={emp.id} />

                    {/* Status */}
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                      emp.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    }`}>
                      {emp.isActive ? "نشط" : "معطّل"}
                    </span>

                    {/* Actions */}
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEdit(emp)}
                        className="p-2 rounded-lg hover:bg-primary/10 text-primary transition-colors"
                        title="تعديل"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(emp)}
                        className="p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                        title="حذف"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-black text-foreground">
                {editTarget ? "تعديل بيانات الموظف" : "إضافة موظف جديد"}
              </h2>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">
                  اسم الموظف <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="الاسم الكامل"
                  required
                  autoFocus
                  className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>

              {/* Role */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">المسمى الوظيفي</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                  className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                >
                  <option value="">-- اختر المسمى --</option>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">القسم</label>
                <select
                  value={form.departmentId}
                  onChange={(e) => setForm((p) => ({ ...p, departmentId: e.target.value }))}
                  className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                >
                  <option value="">-- بدون قسم --</option>
                  {departments?.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">رقم الجوال</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="05xxxxxxxx"
                  dir="ltr"
                  className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="example@alsubaie.com"
                  dir="ltr"
                  className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={isPending || !form.name.trim()}
                  className="flex-1 brand-gradient text-white py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-95 disabled:opacity-60"
                >
                  {isPending ? "جاري الحفظ..." : editTarget ? "حفظ التعديلات" : "إضافة الموظف"}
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

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center mb-5">
              <div className="text-5xl mb-3">⚠️</div>
              <h2 className="text-lg font-black text-foreground">تأكيد الحذف</h2>
              <p className="text-sm text-muted-foreground mt-2">
                هل أنت متأكد من حذف الموظف{" "}
                <span className="font-bold text-foreground">"{deleteConfirm.name}"</span>؟
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => deleteEmp.mutate({ id: deleteConfirm.id })}
                disabled={deleteEmp.isPending}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-bold text-sm transition-all disabled:opacity-60"
              >
                {deleteEmp.isPending ? "جاري الحذف..." : "نعم، احذف"}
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
