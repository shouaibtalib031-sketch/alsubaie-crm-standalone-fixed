/**
 * Green API WhatsApp Service
 * Handles sending messages and processing incoming webhooks
 */
import { eq, and, desc } from "drizzle-orm";
import { getDb } from "./db";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import { whatsappConversations, whatsappMessages, tickets } from "../drizzle/schema";

const INSTANCE_ID = process.env.GREEN_API_INSTANCE_ID!;
const API_TOKEN = process.env.GREEN_API_TOKEN!;
const BASE_URL = `https://api.green-api.com/waInstance${INSTANCE_ID}`;

// ─── Send a WhatsApp text message ─────────────────────────────────────────────
export async function sendWhatsAppMessage(phone: string, message: string): Promise<string | null> {
  try {
    const chatId = phone.includes("@") ? phone : `${phone}@c.us`;
    const resp = await fetch(`${BASE_URL}/sendMessage/${API_TOKEN}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId, message }),
    });
    const data = (await resp.json()) as { idMessage?: string };
    return data.idMessage ?? null;
  } catch (err) {
    console.error("[WhatsApp] sendMessage error:", err);
    return null;
  }
}

// ─── Set webhook URL on Green API ─────────────────────────────────────────────
export async function setWebhook(webhookUrl: string): Promise<boolean> {
  try {
    const resp = await fetch(`${BASE_URL}/setSettings/${API_TOKEN}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        webhookUrl,
        outgoingWebhook: "no",
        stateWebhook: "no",
        incomingWebhook: "yes",
      }),
    });
    const data = (await resp.json()) as { saveSettings?: boolean };
    return data.saveSettings === true;
  } catch (err) {
    console.error("[WhatsApp] setWebhook error:", err);
    return false;
  }
}

// ─── Get instance state ────────────────────────────────────────────────────────
export async function getInstanceState(): Promise<string> {
  try {
    const resp = await fetch(`${BASE_URL}/getStateInstance/${API_TOKEN}`);
    const data = (await resp.json()) as { stateInstance?: string };
    return data.stateInstance ?? "unknown";
  } catch {
    return "error";
  }
}

// ─── Get webhook settings ──────────────────────────────────────────────────────
export async function getWebhookSettings(): Promise<{ webhookUrl: string; incomingWebhook: string } | null> {
  try {
    const resp = await fetch(`${BASE_URL}/getSettings/${API_TOKEN}`);
    const data = (await resp.json()) as { webhookUrl?: string; incomingWebhook?: string };
    return {
      webhookUrl: data.webhookUrl ?? "",
      incomingWebhook: data.incomingWebhook ?? "no",
    };
  } catch {
    return null;
  }
}

// ─── Generate AI reply ────────────────────────────────────────────────────────
async function generateAiReply(
  customerMessage: string,
  history: Array<{ role: "user" | "assistant"; text: string }>
): Promise<string> {
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    {
      role: "system",
      content: `أنت مساعد خدمة عملاء ذكي لشركة "عبدالله مبارك السبيعي للمخبوزات".
مهمتك الرد على استفسارات وشكاوى العملاء عبر واتساب باللغة العربية بأسلوب ودود ومهني.
- رد بإيجاز ووضوح (3-4 جمل كحد أقصى)
- إذا كانت شكوى: اعتذر وأكد أنه سيتم معالجتها
- إذا كان استفساراً: أجب بما تعرف أو أحل للتواصل مع الفريق
- لا تعطِ معلومات حساسة أو أسعاراً محددة
- أنهِ بجملة تشجيعية قصيرة`,
    },
    ...history.map((h) => ({ role: h.role, content: h.text })),
    { role: "user", content: customerMessage },
  ];

  const response = await invokeLLM({ messages });
  const content = response?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  return "شكراً لتواصلك مع شركة عبدالله مبارك السبيعي للمخبوزات. سيتم التواصل معك في أقرب وقت ممكن. 🌟";
}

// ─── Process incoming webhook payload ────────────────────────────────────────
export async function processIncomingWebhook(body: Record<string, unknown>): Promise<void> {
  try {
    // Only handle incoming text messages
    if (body.typeWebhook !== "incomingMessageReceived") return;

    const msgData = body.messageData as Record<string, unknown> | undefined;
    if (!msgData || msgData.typeMessage !== "textMessage") return;

    const senderData = body.senderData as Record<string, unknown> | undefined;
    const rawPhone = (senderData?.chatId as string) ?? "";
    // Ignore group messages
    if (rawPhone.includes("@g.us")) return;

    const phone = rawPhone.replace("@c.us", "");
    const senderName = (senderData?.senderName as string) ?? phone;
    const messageText = ((msgData.textMessageData as Record<string, unknown>)?.textMessage as string) ?? "";
    const greenMsgId = (body.idMessage as string) ?? "";

    if (!phone || !messageText) return;

    const db = await getDb();
    if (!db) return;

    // ── 1. Find or create conversation ──────────────────────────────────────
    const existingConvs = await db
      .select({ id: whatsappConversations.id, ticketId: whatsappConversations.ticketId })
      .from(whatsappConversations)
      .where(and(eq(whatsappConversations.phoneNumber, phone), eq(whatsappConversations.status, "open")))
      .limit(1);

    let conversationId: number;
    let ticketId: number | null = null;

    if (existingConvs.length > 0) {
      conversationId = existingConvs[0].id;
      ticketId = existingConvs[0].ticketId ?? null;
      // Update last message
      await db
        .update(whatsappConversations)
        .set({ lastMessage: messageText.substring(0, 255), lastMessageAt: new Date(), customerName: senderName })
        .where(eq(whatsappConversations.id, conversationId));
    } else {
      // New conversation → create ticket automatically
      const ticketNumber = `WA-${Date.now().toString().slice(-6)}`;
      await db.insert(tickets).values({
        ticketNumber,
        title: `رسالة واتساب من ${senderName} (${phone})`,
        description: `رسالة واتساب من الرقم: ${phone}\n\n${messageText}`,
        status: "open",
        priority: "medium",
        category: "complaint",
        channel: "whatsapp",
      });

      // Get the inserted ticket ID
      const newTickets = await db
        .select({ id: tickets.id })
        .from(tickets)
        .where(eq(tickets.ticketNumber, ticketNumber))
        .limit(1);

      ticketId = newTickets[0]?.id ?? null;

      // Create conversation
      await db.insert(whatsappConversations).values({
        phoneNumber: phone,
        customerName: senderName,
        ticketId: ticketId ?? undefined,
        lastMessage: messageText.substring(0, 255),
        lastMessageAt: new Date(),
      });

      // Get the new conversation ID
      const newConvs = await db
        .select({ id: whatsappConversations.id })
        .from(whatsappConversations)
        .where(eq(whatsappConversations.phoneNumber, phone))
        .limit(1);

      conversationId = newConvs[0]?.id ?? 0;

      // Notify owner about new WhatsApp ticket
      await notifyOwner({
        title: `📱 رسالة واتساب جديدة من ${senderName}`,
        content: `الرقم: ${phone}\nالرسالة: ${messageText}\nرقم التذكرة: ${ticketNumber}`,
      });
    }

    if (!conversationId) return;

    // ── 2. Save inbound message ──────────────────────────────────────────────
    await db.insert(whatsappMessages).values({
      conversationId,
      direction: "inbound",
      messageText,
      isAiReply: 0,
      greenApiMessageId: greenMsgId,
    });

    // ── 3. Fetch recent history for AI context ───────────────────────────────
    const historyRows = await db
      .select({ direction: whatsappMessages.direction, messageText: whatsappMessages.messageText })
      .from(whatsappMessages)
      .where(eq(whatsappMessages.conversationId, conversationId))
      .orderBy(desc(whatsappMessages.createdAt))
      .limit(10);

    const history = historyRows.reverse().map((r) => ({
      role: r.direction === "inbound" ? ("user" as const) : ("assistant" as const),
      text: r.messageText,
    }));

    // ── 4. Generate AI reply ─────────────────────────────────────────────────
    const aiReply = await generateAiReply(messageText, history);

    // ── 5. Send reply via WhatsApp ───────────────────────────────────────────
    const outMsgId = await sendWhatsAppMessage(phone, aiReply);

    // ── 6. Save outbound message ─────────────────────────────────────────────
    await db.insert(whatsappMessages).values({
      conversationId,
      direction: "outbound",
      messageText: aiReply,
      isAiReply: 1,
      greenApiMessageId: outMsgId ?? "",
    });

    console.log(`[WhatsApp] Processed message from ${phone}, ticket: ${ticketId}, replied with AI`);
  } catch (err) {
    console.error("[WhatsApp] processIncomingWebhook error:", err);
  }
}
