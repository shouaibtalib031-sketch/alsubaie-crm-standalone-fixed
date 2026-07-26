import { z } from "zod";
import { eq, desc, sql } from "drizzle-orm";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { whatsappConversations, whatsappMessages } from "../../drizzle/schema";
import { sendWhatsAppMessage, setWebhook, getInstanceState, getWebhookSettings } from "../whatsapp";

export const whatsappRouter = router({
  // Get all conversations
  conversations: protectedProcedure
    .input(z.object({ limit: z.number().optional().default(50) }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(whatsappConversations)
        .orderBy(desc(whatsappConversations.lastMessageAt))
        .limit(input?.limit ?? 50);
    }),

  // Get messages for a conversation
  messages: protectedProcedure
    .input(z.object({ conversationId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(whatsappMessages)
        .where(eq(whatsappMessages.conversationId, input.conversationId))
        .orderBy(whatsappMessages.createdAt);
    }),

  // Send a manual message
  sendMessage: protectedProcedure
    .input(z.object({ conversationId: z.number(), message: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");

      const convRows = await db
        .select({ phoneNumber: whatsappConversations.phoneNumber })
        .from(whatsappConversations)
        .where(eq(whatsappConversations.id, input.conversationId))
        .limit(1);

      if (!convRows.length) throw new Error("Conversation not found");
      const phone = convRows[0].phoneNumber;

      const msgId = await sendWhatsAppMessage(phone, input.message);

      await db.insert(whatsappMessages).values({
        conversationId: input.conversationId,
        direction: "outbound",
        messageText: input.message,
        isAiReply: 0,
        greenApiMessageId: msgId ?? "",
      });

      await db
        .update(whatsappConversations)
        .set({ lastMessage: input.message.substring(0, 255), lastMessageAt: new Date() })
        .where(eq(whatsappConversations.id, input.conversationId));

      return { success: true, messageId: msgId };
    }),

  // Close a conversation
  closeConversation: protectedProcedure
    .input(z.object({ conversationId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      await db
        .update(whatsappConversations)
        .set({ status: "closed" })
        .where(eq(whatsappConversations.id, input.conversationId));
      return { success: true };
    }),

  // Get instance status
  instanceStatus: protectedProcedure.query(async () => {
    const state = await getInstanceState();
    const settings = await getWebhookSettings();
    return {
      state,
      webhookUrl: settings?.webhookUrl ?? "",
      incomingWebhook: settings?.incomingWebhook ?? "no",
    };
  }),

  // Set webhook URL
  setupWebhook: protectedProcedure
    .input(z.object({ webhookUrl: z.string().url() }))
    .mutation(async ({ input }) => {
      const result = await setWebhook(input.webhookUrl);
      return { success: result };
    }),

  // Stats
  stats: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { total: 0, open: 0, closed: 0, totalMessages: 0 };

    const [convStats] = await db
      .select({
        total: sql<number>`COUNT(*)`,
        open: sql<number>`SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END)`,
        closed: sql<number>`SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END)`,
      })
      .from(whatsappConversations);

    const [msgStats] = await db
      .select({ totalMessages: sql<number>`COUNT(*)` })
      .from(whatsappMessages);

    return {
      total: Number(convStats?.total ?? 0),
      open: Number(convStats?.open ?? 0),
      closed: Number(convStats?.closed ?? 0),
      totalMessages: Number(msgStats?.totalMessages ?? 0),
    };
  }),
});
