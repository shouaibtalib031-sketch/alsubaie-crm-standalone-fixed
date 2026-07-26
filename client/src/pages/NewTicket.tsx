import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { toast } from "sonner";

export default function NewTicket() {
  const [, navigate] = useLocation();
  const [form, setForm] = useState({
    title: "", description: "",
    priority: "medium", category: "inquiry", channel: "web_form",
    customerName: "", customerPhone: "", customerEmail: "",
    customerId: "",
    departmentId: "",
    branchName: "",
  });
  const [useExisting, setUseExisting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState<string>("");
  const [attachmentPreview, setAttachmentPreview] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: customers } = trpc.customers.list.useQuery();
  const { data: departments } = trpc.departments.list.useQuery();

  const createTicket = trpc.tickets.create.useMutation({
    onSuccess: (ticket) => {
      toast.success(`تم إنشاء التذكرة ${ticket?.ticketNumber} بنجاح`);
      navigate(`/tickets/${ticket?.id}`);
    },
    onError: () => toast.error("حدث خطأ أثناء إنشاء التذكرة"),
  });
  const classifyTicket = trpc.ai.classifyTicket.useMutation();

  const handleAiClassify = async () => {
    if (!form.title) { toast.error("أدخل عنوان التذكرة أولاً"); return; }
    setAiLoading(true);
    try {
      const result = await classifyTicket.mutateAsync({ title: form.title, description: form.description });
      if (result) {
        const updates: Partial<typeof form> = {
          category: result.category,
          priority: result.priority,
        };
        // Auto-fill department if AI returned one
        if (result.departmentId) {
          updates.departmentId = String(result.departmentId);
        }
        setForm((p) => ({ ...p, ...updates }));
        const deptName = result.departmentId && departments
          ? departments.find((d) => d.id === result.departmentId)?.name
          : null;
        const parts = [
          `النوع: ${result.category}`,
          `الأولوية: ${result.priority}`,
          deptName ? `القسم: ${deptName}` : null,
        ].filter(Boolean).join(" | ");
        toast.success(`✅ تم التصنيف التلقائي\n${parts}`, { duration: 4000 });
      } else {
        toast.error("تعذّر التصنيف الذكي، حاول مرة أخرى");
      }
    } catch {
      toast.error("حدث خطأ أثناء التصنيف");
    } finally {
      setAiLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("حجم الصورة يجب أن يكون أقل من 5 ميجابايت");
      return;
    }
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("يُسمح فقط بصور JPG وPNG وWEBP");
      return;
    }
    setUploadingImage(true);
    try {
      // Read as base64 for preview and upload
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const dataUrl = ev.target?.result as string;
        setAttachmentPreview(dataUrl);
        try {
          // Upload to server storage
          const response = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileData: dataUrl, fileName: file.name, mimeType: file.type }),
          });
          if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || "فشل الرفع");
          }
          const { url } = await response.json();
          setAttachmentUrl(url);
          toast.success("تم رفع الصورة بنجاح");
        } catch (uploadErr: any) {
          setAttachmentPreview("");
          toast.error(uploadErr.message || "فشل رفع الصورة");
        } finally {
          setUploadingImage(false);
        }
      };
      reader.onerror = () => {
        toast.error("تعذر قراءة الملف");
        setUploadingImage(false);
      };
      reader.readAsDataURL(file);
    } catch {
      toast.error("فشل رفع الصورة");
      setUploadingImage(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title) return;
    createTicket.mutate({
      title: form.title,
      description: form.description,
      priority: form.priority as any,
      category: form.category as any,
      channel: form.channel as any,
      customerId: useExisting && form.customerId ? parseInt(form.customerId) : undefined,
      customerName: !useExisting ? form.customerName : undefined,
      customerPhone: !useExisting ? form.customerPhone : undefined,
      customerEmail: !useExisting ? form.customerEmail : undefined,
      departmentId: form.departmentId ? parseInt(form.departmentId) : undefined,
      branchName: form.branchName || undefined,
      attachmentUrl: attachmentUrl || undefined,
    });
  };

  return (
    <AppLayout>
      <div className="max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate("/tickets")} className="p-2 rounded-xl hover:bg-accent transition-colors text-xl">←</button>
          <div>
            <h1 className="text-2xl font-black text-foreground">تذكرة جديدة</h1>
            <p className="text-muted-foreground text-sm">أنشئ طلباً أو شكوى جديدة</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title & Description */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-foreground">تفاصيل الطلب</h3>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">عنوان الطلب *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="اكتب عنواناً واضحاً للطلب..."
                  required
                  className="flex-1 border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
                <button
                  type="button"
                  onClick={handleAiClassify}
                  disabled={aiLoading}
                  className="bg-primary/10 text-primary border border-primary/20 px-4 py-3 rounded-xl text-sm font-semibold hover:bg-primary/20 transition-all active:scale-95 disabled:opacity-50 shrink-0"
                >
                  {aiLoading ? "..." : "🤖 تصنيف ذكي"}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">الوصف التفصيلي</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="اشرح طلبك أو شكواك بالتفصيل..."
                rows={4}
                className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
              />
            </div>

            {/* Image Attachment */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">إرفاق صورة (اختياري)</label>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-xl p-4 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all text-center"
              >
                {attachmentPreview ? (
                  <div className="relative">
                    <img
                      src={attachmentPreview}
                      alt="الصورة المرفقة"
                      className="max-h-40 mx-auto rounded-lg object-contain"
                    />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setAttachmentUrl(""); setAttachmentPreview(""); }}
                      className="absolute top-1 left-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="text-muted-foreground">
                    <div className="text-3xl mb-2">📷</div>
                    <p className="text-sm font-medium">اضغط لرفع صورة</p>
                    <p className="text-xs mt-1">PNG, JPG, WEBP — حتى 5 ميجابايت</p>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
              {uploadingImage && <p className="text-xs text-primary mt-1">جاري رفع الصورة...</p>}
            </div>
          </div>

          {/* Classification */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-foreground mb-4">التصنيف والأولوية</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">نوع الطلب</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                >
                  <option value="complaint">شكوى</option>
                  <option value="request">طلب خدمة</option>
                  <option value="inquiry">استفسار</option>
                  <option value="suggestion">اقتراح تحسين</option>
                  <option value="other">أخرى</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">الأولوية</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                  className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                >
                  <option value="urgent">🔴 عاجل جداً</option>
                  <option value="high">🟠 عالي</option>
                  <option value="medium">🟡 متوسط</option>
                  <option value="low">🟢 منخفض</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">قناة الاستقبال</label>
                <select
                  value={form.channel}
                  onChange={(e) => setForm((p) => ({ ...p, channel: e.target.value }))}
                  className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                >
                  <option value="whatsapp">📱 واتساب</option>
                  <option value="email">📧 بريد إلكتروني</option>
                  <option value="web_form">🌐 نموذج ويب</option>
                  <option value="phone">📞 هاتف</option>
                  <option value="other">أخرى</option>
                </select>
              </div>
            </div>
          </div>

          {/* Department & Branch */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-foreground mb-4">توجيه الطلب</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">القسم المختص</label>
                <select
                  value={form.departmentId}
                  onChange={(e) => setForm((p) => ({ ...p, departmentId: e.target.value }))}
                  className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                >
                  <option value="">اختر القسم...</option>
                  {departments?.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
                {form.departmentId && departments && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {departments.find((d) => d.id === parseInt(form.departmentId))?.description}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">اسم الفرع</label>
                <input
                  type="text"
                  value={form.branchName}
                  onChange={(e) => setForm((p) => ({ ...p, branchName: e.target.value }))}
                  placeholder="مثال: فرع الرياض الشمالية"
                  className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
                <p className="text-xs text-muted-foreground mt-1">اكتب اسم الفرع المعني بالشكوى</p>
              </div>
            </div>
          </div>

          {/* Customer */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-foreground">بيانات العميل</h3>
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={useExisting}
                  onChange={(e) => setUseExisting(e.target.checked)}
                  className="rounded"
                />
                عميل موجود في النظام
              </label>
            </div>
            {useExisting ? (
              <select
                value={form.customerId}
                onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}
                className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              >
                <option value="">اختر عميلاً...</option>
                {customers?.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} {c.phone ? `- ${c.phone}` : ""}</option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">الاسم</label>
                  <input
                    type="text"
                    value={form.customerName}
                    onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
                    placeholder="اسم العميل"
                    className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">الجوال</label>
                  <input
                    type="tel"
                    value={form.customerPhone}
                    onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))}
                    placeholder="05xxxxxxxx"
                    className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">البريد</label>
                  <input
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => setForm((p) => ({ ...p, customerEmail: e.target.value }))}
                    placeholder="email@example.com"
                    className="w-full border border-input rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    dir="ltr"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={createTicket.isPending || !form.title}
            className="w-full brand-gradient text-white py-4 rounded-xl font-bold text-base hover:opacity-90 transition-all active:scale-95 disabled:opacity-60 shadow-lg shadow-primary/30"
          >
            {createTicket.isPending ? "جاري الإنشاء..." : "إنشاء التذكرة ←"}
          </button>
        </form>
      </div>
    </AppLayout>
  );
}
