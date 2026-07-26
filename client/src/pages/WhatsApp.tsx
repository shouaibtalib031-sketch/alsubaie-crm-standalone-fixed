import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  MessageCircle, Send, CheckCircle, XCircle, Wifi, WifiOff,
  RefreshCw, Settings, MessageSquare, Users, Bot, Phone
} from "lucide-react";

export default function WhatsApp() {
  const [selectedConvId, setSelectedConvId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [webhookInput, setWebhookInput] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  const { data: stats, refetch: refetchStats } = trpc.whatsapp.stats.useQuery();
  const { data: conversations = [], refetch: refetchConvs } = trpc.whatsapp.conversations.useQuery();
  const { data: messages = [], refetch: refetchMsgs } = trpc.whatsapp.messages.useQuery(
    { conversationId: selectedConvId! },
    { enabled: !!selectedConvId, refetchInterval: 5000 }
  );
  const { data: instanceStatus, refetch: refetchStatus } = trpc.whatsapp.instanceStatus.useQuery(
    undefined, { refetchInterval: 30000 }
  );

  const sendMsg = trpc.whatsapp.sendMessage.useMutation({
    onSuccess: () => {
      setReplyText("");
      refetchMsgs();
      refetchConvs();
      toast.success("تم إرسال الرسالة بنجاح");
    },
    onError: () => toast.error("فشل إرسال الرسالة"),
  });

  const closeConv = trpc.whatsapp.closeConversation.useMutation({
    onSuccess: () => {
      refetchConvs();
      setSelectedConvId(null);
      toast.success("تم إغلاق المحادثة");
    },
  });

  const setupWebhook = trpc.whatsapp.setupWebhook.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("تم ضبط Webhook بنجاح");
        refetchStatus();
      } else {
        toast.error("فشل ضبط Webhook");
      }
    },
  });

  const selectedConv = (conversations as Array<Record<string, unknown>>).find(
    (c) => (c.id as number) === selectedConvId
  );

  const isConnected = instanceStatus?.state === "authorized";

  const autoWebhookUrl = `${window.location.origin}/api/whatsapp/webhook`;

  return (
    <AppLayout>
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">إدارة واتساب</h1>
            <p className="text-gray-500 mt-1">استقبال وإدارة رسائل العملاء عبر واتساب</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => { refetchConvs(); refetchStats(); refetchStatus(); }}>
              <RefreshCw className="h-4 w-4 ml-1" /> تحديث
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowSettings(!showSettings)}>
              <Settings className="h-4 w-4 ml-1" /> الإعدادات
            </Button>
          </div>
        </div>

        {/* Connection Status */}
        <Card className={`border-2 ${isConnected ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              {isConnected ? (
                <Wifi className="h-5 w-5 text-green-600" />
              ) : (
                <WifiOff className="h-5 w-5 text-red-600" />
              )}
              <div>
                <p className={`font-semibold ${isConnected ? "text-green-700" : "text-red-700"}`}>
                  {isConnected ? "✅ الرقم متصل ونشط" : "❌ الرقم غير متصل"}
                </p>
                <p className="text-sm text-gray-600">
                  حالة الاتصال: <span className="font-mono">{instanceStatus?.state ?? "جاري التحقق..."}</span>
                  {instanceStatus?.webhookUrl && (
                    <span className="mr-3">
                      | Webhook: <span className="text-green-600 font-mono text-xs">{instanceStatus.webhookUrl ? "✓ مضبوط" : "غير مضبوط"}</span>
                    </span>
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Webhook Settings */}
        {showSettings && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">ضبط Webhook لاستقبال الرسائل</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-gray-600">
                اضغط "ضبط تلقائي" لربط واتساب بالمنصة تلقائياً، أو أدخل رابطاً مخصصاً:
              </p>
              <div className="flex gap-2">
                <Input
                  dir="ltr"
                  placeholder={autoWebhookUrl}
                  value={webhookInput}
                  onChange={(e) => setWebhookInput(e.target.value)}
                  className="font-mono text-sm"
                />
                <Button
                  onClick={() => setupWebhook.mutate({ webhookUrl: webhookInput || autoWebhookUrl })}
                  disabled={setupWebhook.isPending}
                  className="bg-green-600 hover:bg-green-700 text-white whitespace-nowrap"
                >
                  {setupWebhook.isPending ? "جاري الضبط..." : "ضبط تلقائي"}
                </Button>
              </div>
              <p className="text-xs text-gray-400 font-mono" dir="ltr">{autoWebhookUrl}</p>
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "إجمالي المحادثات", value: (stats as Record<string, number> | undefined)?.total ?? 0, icon: Users, color: "text-blue-600" },
            { label: "محادثات مفتوحة", value: (stats as Record<string, number> | undefined)?.open ?? 0, icon: MessageCircle, color: "text-green-600" },
            { label: "محادثات مغلقة", value: (stats as Record<string, number> | undefined)?.closed ?? 0, icon: CheckCircle, color: "text-gray-500" },
            { label: "إجمالي الرسائل", value: (stats as Record<string, number> | undefined)?.totalMessages ?? 0, icon: MessageSquare, color: "text-purple-600" },
          ].map((s) => (
            <Card key={s.label}>
              <CardContent className="p-4 flex items-center gap-3">
                <s.icon className={`h-8 w-8 ${s.color}`} />
                <div>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-xs text-gray-500">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Chat Interface */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[600px]">
          {/* Conversations List */}
          <Card className="flex flex-col">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-green-600" />
                المحادثات ({(conversations as unknown[]).length})
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-0 overflow-hidden">
              <ScrollArea className="h-full">
                {(conversations as Array<Record<string, unknown>>).length === 0 ? (
                  <div className="p-6 text-center text-gray-400">
                    <Phone className="h-10 w-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد محادثات بعد</p>
                    <p className="text-xs mt-1">ستظهر هنا عند استقبال رسائل واتساب</p>
                  </div>
                ) : (
                  (conversations as Array<Record<string, unknown>>).map((conv) => (
                    <div
                      key={conv.id as number}
                      onClick={() => setSelectedConvId(conv.id as number)}
                      className={`p-3 cursor-pointer border-b hover:bg-gray-50 transition-colors ${
                        selectedConvId === conv.id ? "bg-green-50 border-r-4 border-r-green-500" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">{conv.customerName as string}</span>
                        <Badge
                          variant={conv.status === "open" ? "default" : "secondary"}
                          className={`text-xs ${conv.status === "open" ? "bg-green-100 text-green-700" : ""}`}
                        >
                          {conv.status === "open" ? "مفتوحة" : "مغلقة"}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 truncate">{conv.lastMessage as string}</p>
                      <p className="text-xs text-gray-400 mt-1 font-mono" dir="ltr">{conv.phoneNumber as string}</p>
                    </div>
                  ))
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Chat Window */}
          <Card className="md:col-span-2 flex flex-col">
            {selectedConv ? (
              <>
                <CardHeader className="pb-2 border-b">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center">
                        <MessageCircle className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{selectedConv.customerName as string}</p>
                        <p className="text-xs text-gray-400 font-mono" dir="ltr">{selectedConv.phoneNumber as string}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {selectedConv.status === "open" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => closeConv.mutate({ conversationId: selectedConvId! })}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          <XCircle className="h-3 w-3 ml-1" /> إغلاق
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-3">
                    {(messages as Array<Record<string, unknown>>).map((msg) => (
                      <div
                        key={msg.id as number}
                        className={`flex ${msg.direction === "outbound" ? "justify-start" : "justify-end"}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                            msg.direction === "outbound"
                              ? "bg-green-500 text-white rounded-tl-sm"
                              : "bg-gray-100 text-gray-800 rounded-tr-sm"
                          }`}
                        >
                          {msg.direction === "outbound" && (msg.isAiReply as number) === 1 && (
                            <div className="flex items-center gap-1 mb-1 opacity-80">
                              <Bot className="h-3 w-3" />
                              <span className="text-xs">رد ذكي تلقائي</span>
                            </div>
                          )}
                          <p className="leading-relaxed">{msg.messageText as string}</p>
                          <p className={`text-xs mt-1 ${msg.direction === "outbound" ? "text-green-100" : "text-gray-400"}`}>
                            {new Date(msg.createdAt as string).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    ))}
                    {(messages as unknown[]).length === 0 && (
                      <div className="text-center text-gray-400 py-8">
                        <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">لا توجد رسائل في هذه المحادثة</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>

                <Separator />

                {/* Reply Box */}
                {selectedConv.status === "open" && (
                  <div className="p-3 flex gap-2">
                    <Textarea
                      placeholder="اكتب ردك هنا..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="resize-none text-sm min-h-[60px]"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          if (replyText.trim()) {
                            sendMsg.mutate({ conversationId: selectedConvId!, message: replyText.trim() });
                          }
                        }
                      }}
                    />
                    <Button
                      onClick={() => {
                        if (replyText.trim()) {
                          sendMsg.mutate({ conversationId: selectedConvId!, message: replyText.trim() });
                        }
                      }}
                      disabled={sendMsg.isPending || !replyText.trim()}
                      className="bg-green-600 hover:bg-green-700 text-white self-end"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <MessageCircle className="h-16 w-16 mx-auto mb-4 opacity-20" />
                  <p className="text-lg font-medium">اختر محادثة للبدء</p>
                  <p className="text-sm mt-1">ستظهر رسائل واتساب هنا تلقائياً</p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
