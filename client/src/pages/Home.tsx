import { Link } from "wouter";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const features = [
  {
    icon: "🎫",
    title: "نظام التذاكر الذكي",
    desc: "إدارة شاملة لطلبات وشكاوى العملاء من البداية إلى النهاية مع تتبع كامل لكل تذكرة وسجل تفاعلاتها.",
  },
  {
    icon: "📊",
    title: "لوحة تحكم تشغيلية",
    desc: "رؤية فورية لمؤشرات الأداء الرئيسية (KPIs) وإحصائيات الطلبات والفريق في الوقت الفعلي.",
  },
  {
    icon: "🔄",
    title: "تعدد القنوات",
    desc: "استقبال الطلبات عبر واتساب، البريد الإلكتروني، نماذج الويب، والهاتف في منصة موحدة.",
  },
  {
    icon: "🤖",
    title: "مساعد ذكي بالعربية",
    desc: "مساعد AI يفهم العربية ويصنّف الطلبات تلقائياً ويقترح ردوداً مناسبة ويحلل البيانات.",
  },
  {
    icon: "⏱️",
    title: "إدارة SLA",
    desc: "تتبع اتفاقيات مستوى الخدمة مع تنبيهات تلقائية عند اقتراب المواعيد أو تجاوزها.",
  },
  {
    icon: "📈",
    title: "تقارير تحليلية",
    desc: "تقارير مفصلة عن أداء الفريق ورضا العملاء والطلبات المكتملة قابلة للتصدير.",
  },
  {
    icon: "👥",
    title: "إدارة العملاء",
    desc: "سجل كامل لكل عميل مع تاريخ تفاعلاته وطلباته ومعلومات التواصل.",
  },
  {
    icon: "🔔",
    title: "إشعارات تلقائية",
    desc: "تنبيهات فورية لمالك النظام عند ورود تذاكر جديدة أو تجاوز مواعيد SLA.",
  },
];

const stats = [
  { value: "٩٨٪", label: "رضا العملاء" },
  { value: "+٥٠٠", label: "طلب شهرياً" },
  { value: "٢ ساعة", label: "متوسط وقت الحل" },
  { value: "٢٤/٧", label: "دعم متواصل" },
];

const steps = [
  { num: "١", title: "استقبال الطلب", desc: "يصل الطلب من أي قناة (واتساب، بريد، موقع) ويُسجَّل تلقائياً في النظام." },
  { num: "٢", title: "التصنيف والتوجيه", desc: "يصنّف المساعد الذكي الطلب ويحدد أولويته ويوجهه للفريق المختص." },
  { num: "٣", title: "المعالجة والمتابعة", desc: "يتابع الفريق الطلب مع تحديث العميل بالحالة وتسجيل كل خطوة." },
  { num: "٤", title: "الإغلاق والتقييم", desc: "يُحلّ الطلب ويُقيّم العميل التجربة لتحسين الخدمة باستمرار." },
];

export default function Home() {
  const [contactForm, setContactForm] = useState({ name: "", phone: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const createTicket = trpc.tickets.create.useMutation();

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.message) return;
    setSubmitting(true);
    try {
      await createTicket.mutateAsync({
        title: `استفسار من ${contactForm.name}`,
        description: contactForm.message,
        priority: "medium",
        category: "inquiry",
        channel: "web_form",
        customerName: contactForm.name,
        customerPhone: contactForm.phone,
      });
      toast.success("تم إرسال طلبك بنجاح! سنتواصل معك قريباً.");
      setContactForm({ name: "", phone: "", message: "" });
    } catch {
      toast.error("حدث خطأ، يرجى المحاولة مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background font-sans" dir="rtl">
      {/* ─── Navbar ─────────────────────────────────────────────────── */}
      <nav className="fixed top-0 right-0 left-0 z-50 glass border-b border-border/50 shadow-sm">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 brand-gradient rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-md">
              🍞
            </div>
            <div>
              <div className="font-bold text-sm text-foreground leading-tight">عبدالله مبارك السبيعي</div>
              <div className="text-xs text-muted-foreground">للمخبوزات</div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium">
            <a href="#features" className="text-muted-foreground hover:text-primary transition-colors">الخدمات</a>
            <a href="#how" className="text-muted-foreground hover:text-primary transition-colors">كيف يعمل</a>
            <a href="#contact" className="text-muted-foreground hover:text-primary transition-colors">تواصل معنا</a>
          </div>
          <Link href="/dashboard">
            <button className="bg-primary text-primary-foreground px-5 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-all active:scale-95 shadow-md">
              لوحة التحكم
            </button>
          </Link>
        </div>
      </nav>

      {/* ─── Hero ───────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 hero-pattern opacity-60" />
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-secondary/20 rounded-full blur-3xl translate-x-1/4 translate-y-1/4" />
        <div className="container relative">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-semibold mb-6 animate-fade-in">
              <span className="w-2 h-2 bg-primary rounded-full animate-pulse-soft" />
              منصة إدارة خدمة العملاء
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-foreground leading-tight mb-6 animate-fade-in-up">
              <span className="text-brand-gradient">عبدالله مبارك السبيعي</span>
              <br />
              <span className="text-2xl md:text-3xl font-bold text-muted-foreground">للمخبوزات</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-10 leading-relaxed animate-fade-in-up delay-100">
              منصة متكاملة لإدارة طلبات وشكاوى العملاء بكفاءة عالية، مدعومة بالذكاء الاصطناعي
              لتقديم أفضل تجربة خدمة في قطاع المخبوزات.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up delay-200">
              <Link href="/dashboard">
                <button className="brand-gradient text-white px-8 py-4 rounded-xl text-base font-bold hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-primary/30">
                  ادخل لوحة التحكم ←
                </button>
              </Link>
              <a href="#contact">
                <button className="bg-card border border-border text-foreground px-8 py-4 rounded-xl text-base font-semibold hover:bg-accent transition-all active:scale-95">
                  تقديم طلب جديد
                </button>
              </a>
            </div>
          </div>

          {/* Stats bar */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in-up delay-300">
            {stats.map((s, i) => (
              <div key={i} className="bg-card border border-border rounded-2xl p-6 text-center card-hover shadow-sm">
                <div className="text-3xl font-black text-primary mb-1">{s.value}</div>
                <div className="text-sm text-muted-foreground font-medium">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Features ───────────────────────────────────────────────── */}
      <section id="features" className="py-24 bg-muted/30">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
              كل ما تحتاجه في <span className="text-brand-gradient">منصة واحدة</span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              حلول متكاملة مصممة خصيصاً لتلبية احتياجات شركة عبدالله مبارك السبيعي للمخبوزات
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="bg-card border border-border rounded-2xl p-6 card-hover shadow-sm animate-fade-in-up"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="text-4xl mb-4">{f.icon}</div>
                <h3 className="font-bold text-foreground mb-2 text-base">{f.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── How it works ───────────────────────────────────────────── */}
      <section id="how" className="py-24">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
              كيف <span className="text-brand-gradient">يعمل النظام؟</span>
            </h2>
            <p className="text-muted-foreground text-lg">أربع خطوات بسيطة لإدارة احترافية لطلبات عملائك</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            <div className="hidden md:block absolute top-8 right-[12.5%] left-[12.5%] h-0.5 bg-gradient-to-l from-primary/20 via-primary/60 to-primary/20" />
            {steps.map((s, i) => (
              <div key={i} className="text-center relative animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="w-16 h-16 brand-gradient rounded-2xl flex items-center justify-center text-white text-2xl font-black mx-auto mb-4 shadow-lg shadow-primary/30 relative z-10">
                  {s.num}
                </div>
                <h3 className="font-bold text-foreground mb-2">{s.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- Request Types --- */}
      <section className="py-20 bg-muted/20">
        <div className="container">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
              أنواع <span className="text-brand-gradient">الطلبات والخدمات</span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              نستقبل جميع أنواع الطلبات ونعالجها بكفاءة واحترافية
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: "📦", title: "طلب توريد", desc: "طلبات توريد المخبوزات والمنتجات للمتاجر والمطاعم", color: "bg-amber-50 border-amber-200" },
              { icon: "🚚", title: "طلب شحن وتوصيل", desc: "تتبع حالة الشحنات وطلبات التوصيل وتعديل المسارات", color: "bg-blue-50 border-blue-200" },
              { icon: "⚠️", title: "شكوى جودة", desc: "الإبلاغ عن مشكلة في جودة المنتج أو عدم مطابقته للمواصفات", color: "bg-red-50 border-red-200" },
              { icon: "🔧", title: "طلب صيانة", desc: "طلبات صيانة المعدات والآلات في الفروع والمصانع", color: "bg-purple-50 border-purple-200" },
              { icon: "💰", title: "استفسار مالي", desc: "استفسارات حول الفواتير والدفعات والحسابات", color: "bg-green-50 border-green-200" },
              { icon: "💡", title: "اقتراح تحسين", desc: "مشاركة أفكارك لتحسين الخدمة وتطوير المنتجات", color: "bg-orange-50 border-orange-200" },
            ].map((item, i) => (
              <div key={i} className={`border rounded-2xl p-6 card-hover shadow-sm ${item.color} animate-fade-in-up`} style={{ animationDelay: `${i * 80}ms` }}>
                <div className="text-4xl mb-3">{item.icon}</div>
                <h3 className="font-bold text-foreground mb-2">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA Banner ─────────────────────────────────────────────── */}
      <section className="py-16 brand-gradient">
        <div className="container text-center text-white">
          <h2 className="text-3xl font-black mb-4">جاهز لتحسين خدمة عملائك؟</h2>
          <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
            انضم إلى منصة عبدالله مبارك السبيعي للمخبوزات وابدأ في إدارة طلباتك باحترافية
          </p>
          <Link href="/dashboard">
            <button className="bg-white text-primary px-8 py-4 rounded-xl font-bold text-base hover:bg-white/90 transition-all active:scale-95 shadow-lg">
              الدخول إلى لوحة التحكم ←
            </button>
          </Link>
        </div>
      </section>

      {/* ─── Contact / New Ticket Form ───────────────────────────────── */}
      <section id="contact" className="py-24 bg-muted/30">
        <div className="container">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-black text-foreground mb-4">
                تواصل معنا أو <span className="text-brand-gradient">أرسل طلبك</span>
              </h2>
              <p className="text-muted-foreground text-lg">نحن هنا لمساعدتك في أي وقت</p>
            </div>
            <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
              <form onSubmit={handleContactSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">الاسم الكامل *</label>
                  <input
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="أدخل اسمك الكامل"
                    required
                    className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">رقم الجوال</label>
                  <input
                    type="tel"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="05xxxxxxxx"
                    className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">رسالتك أو طلبك *</label>
                  <textarea
                    value={contactForm.message}
                    onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder="اكتب طلبك أو شكواك أو استفسارك هنا..."
                    required
                    rows={4}
                    className="w-full border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full brand-gradient text-white py-4 rounded-xl font-bold text-base hover:opacity-90 transition-all active:scale-95 disabled:opacity-60 shadow-lg shadow-primary/30"
                >
                  {submitting ? "جاري الإرسال..." : "إرسال الطلب ←"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────────────────── */}
      <footer className="bg-card border-t border-border py-12">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 brand-gradient rounded-xl flex items-center justify-center text-white text-lg font-bold">
                  🍞
                </div>
                <div>
                  <div className="font-bold text-foreground">عبدالله مبارك السبيعي</div>
                  <div className="text-xs text-muted-foreground">للمخبوزات</div>
                </div>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed">
                منصة متكاملة لإدارة طلبات وشكاوى العملاء بكفاءة واحترافية عالية.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-4">روابط سريعة</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/dashboard" className="hover:text-primary transition-colors">لوحة التحكم</Link></li>
                <li><Link href="/tickets" className="hover:text-primary transition-colors">إدارة التذاكر</Link></li>
                <li><Link href="/customers" className="hover:text-primary transition-colors">إدارة العملاء</Link></li>
                <li><Link href="/reports" className="hover:text-primary transition-colors">التقارير</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-4">تواصل معنا</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">📞 <span>920000000</span></li>
                <li className="flex items-center gap-2">📧 <span>info@alsubaie.com</span></li>
                <li className="flex items-center gap-2">💬 <span>واتساب: 0500000000</span></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
            © {new Date().getFullYear()} شركة عبدالله مبارك السبيعي للمخبوزات. جميع الحقوق محفوظة.
          </div>
        </div>
      </footer>
    </div>
  );
}
