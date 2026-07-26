import { useState, useRef, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";

type Message = { role: "user" | "assistant"; content: string; time: Date };

const suggestions = [
  "كم عدد التذاكر المفتوحة حالياً؟",
  "ما هي أكثر أنواع الشكاوى شيوعاً؟",
  "كيف يمكنني تحسين وقت الاستجابة؟",
  "اقترح رداً على شكوى تأخر التسليم",
  "ما هي أفضل الممارسات لخدمة العملاء في المخبوزات؟",
];

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "مرحباً! أنا المساعد الذكي لشركة عبدالله مبارك السبيعي للمخبوزات 🍞\n\nيمكنني مساعدتك في:\n• الإجابة على استفسارات العملاء\n• تصنيف الطلبات وتحديد أولوياتها\n• اقتراح ردود مناسبة\n• تحليل البيانات التشغيلية\n\nكيف يمكنني مساعدتك اليوم؟",
      time: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { data: stats } = trpc.dashboard.stats.useQuery();

  const chat = trpc.ai.chat.useMutation({
    onSuccess: (data) => {
      setMessages((p) => [...p, { role: "assistant" as const, content: data.reply, time: new Date() }]);
    },
    onError: () => {
      setMessages((p) => [...p, { role: "assistant" as const, content: "عذراً، حدث خطأ. يرجى المحاولة مرة أخرى.", time: new Date() }]);
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (text?: string) => {
    const msg = text || input.trim();
    if (!msg) return;
    setMessages((p) => [...p, { role: "user", content: msg, time: new Date() }]);
    setInput("");
    const context = stats ? `إحصائيات النظام: إجمالي التذاكر ${stats.total}، جديدة ${stats.new}، قيد المعالجة ${stats.inProgress}، محلولة ${stats.resolved}` : undefined;
    chat.mutate({ message: msg, context });
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-[calc(100vh-8rem)] max-w-3xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="w-12 h-12 brand-gradient rounded-2xl flex items-center justify-center text-2xl shadow-md">🤖</div>
          <div>
            <h1 className="text-xl font-black text-foreground">المساعد الذكي</h1>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse-soft" />
              <span className="text-xs text-muted-foreground">متاح الآن - يفهم العربية</span>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto bg-card border border-border rounded-2xl p-4 mb-4 space-y-4 shadow-sm">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""} animate-fade-in`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 ${msg.role === "assistant" ? "brand-gradient text-white" : "bg-primary/20 text-primary"}`}>
                {msg.role === "assistant" ? "🤖" : "👤"}
              </div>
              <div className={`max-w-[80%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col`}>
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "assistant"
                    ? "bg-muted/70 text-foreground rounded-tr-sm"
                    : "bg-primary text-primary-foreground rounded-tl-sm"
                }`}>
                  {msg.content}
                </div>
                <span className="text-xs text-muted-foreground mt-1 px-1">
                  {msg.time.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            </div>
          ))}
          {chat.isPending && (
            <div className="flex gap-3 animate-fade-in">
              <div className="w-8 h-8 rounded-full brand-gradient flex items-center justify-center text-sm shrink-0">🤖</div>
              <div className="bg-muted/70 rounded-2xl rounded-tr-sm px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="flex gap-2 flex-wrap mb-3 shrink-0">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => sendMessage(s)}
                className="text-xs bg-card border border-border text-muted-foreground px-3 py-2 rounded-xl hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-all"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="flex gap-3 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
            placeholder="اكتب سؤالك أو طلبك..."
            disabled={chat.isPending}
            className="flex-1 border border-input rounded-xl px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all disabled:opacity-50"
          />
          <button
            onClick={() => sendMessage()}
            disabled={chat.isPending || !input.trim()}
            className="brand-gradient text-white px-5 py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 shadow-md"
          >
            إرسال
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
