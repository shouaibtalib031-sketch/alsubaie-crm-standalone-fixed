import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  getCustomers, getCustomerById, createCustomer, updateCustomer,
  getTickets, getTicketById, createTicket, updateTicket, addTicketComment,
  getDashboardStats,
  getNotifications, markNotificationRead, markAllNotificationsRead, createNotification,
  getSlaRules,
  getReportData,
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
  getBranches, createBranch,
  getEmployees, getEmployeeById, createEmployee, updateEmployee, deleteEmployee, getEmployeeTicketStats,
  createEmployeeNotification, getEmployeeNotifications, getEmployeeUnreadCount,
  markEmployeeNotificationRead, markAllEmployeeNotificationsRead,
} from "./db";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import { whatsappRouter } from "./routers/whatsapp";

export const appRouter = router({
  whatsapp: whatsappRouter,
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Customers ─────────────────────────────────────────────────────────────
  customers: router({
    list: publicProcedure
      .input(z.object({ search: z.string().optional() }).optional())
      .query(({ input }) => getCustomers(input?.search)),

    byId: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => getCustomerById(input.id)),

    create: publicProcedure
      .input(z.object({
        name: z.string().min(1),
        phone: z.string().optional(),
        email: z.string().email().optional().or(z.literal("")),
        company: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(({ input }) => createCustomer(input)),

    update: publicProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
        company: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return updateCustomer(id, data);
      }),
  }),

  // ─── Tickets ───────────────────────────────────────────────────────────────
  tickets: router({
    list: publicProcedure
      .input(z.object({
        status: z.string().optional(),
        priority: z.string().optional(),
        category: z.string().optional(),
        channel: z.string().optional(),
        search: z.string().optional(),
      }).optional())
      .query(({ input }) => getTickets(input)),

    byId: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => getTicketById(input.id)),

    create: publicProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        priority: z.enum(["urgent", "high", "medium", "low"]).default("medium"),
        category: z.enum(["complaint", "request", "inquiry", "suggestion", "other"]).default("inquiry"),
        channel: z.enum(["whatsapp", "email", "web_form", "phone", "other"]).default("web_form"),
        customerId: z.number().optional(),
        customerName: z.string().optional(),
        customerPhone: z.string().optional(),
        customerEmail: z.string().optional(),
        departmentId: z.number().optional(),
        branchName: z.string().optional(),
        attachmentUrl: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        let customerId = input.customerId;
        // Auto-create customer if name provided
        if (!customerId && input.customerName) {
          const newCustomer = await createCustomer({
            name: input.customerName,
            phone: input.customerPhone,
            email: input.customerEmail,
          });
          customerId = newCustomer?.id;
        }
        const ticket = await createTicket({
          ticketNumber: "", // will be overwritten in createTicket
          title: input.title,
          description: input.description,
          priority: input.priority,
          category: input.category,
          channel: input.channel,
          customerId,
          departmentId: input.departmentId,
          branchName: input.branchName,
          attachmentUrl: input.attachmentUrl,
        });
        // Notify owner
        await createNotification({
          type: "new_ticket",
          title: `تذكرة جديدة: ${ticket?.ticketNumber}`,
          message: `وردت تذكرة جديدة بعنوان: ${input.title}`,
          ticketId: ticket?.id,
        });
        await notifyOwner({
          title: `تذكرة جديدة - ${ticket?.ticketNumber}`,
          content: `وردت تذكرة جديدة بعنوان: "${input.title}" بأولوية ${input.priority} عبر قناة ${input.channel}`,
        });
        return ticket;
      }),

    update: publicProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["new", "open", "in_progress", "resolved", "closed"]).optional(),
        priority: z.enum(["urgent", "high", "medium", "low"]).optional(),
        category: z.enum(["complaint", "request", "inquiry", "suggestion", "other"]).optional(),
        assignedTo: z.number().optional(),
        assignedEmployeeId: z.number().nullable().optional(),
        assignedEmployeeName: z.string().nullable().optional(),
        satisfactionRating: z.number().min(1).max(5).optional(),
        slaBreached: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const ticket = await updateTicket(id, data);
        if (data.status) {
          await createNotification({
            type: "status_change",
            title: `تحديث حالة التذكرة`,
            message: `تم تغيير حالة التذكرة ${ticket?.ticketNumber} إلى ${data.status}`,
            ticketId: id,
          });
        }
        if (data.assignedEmployeeId !== undefined && data.assignedEmployeeId !== null) {
          // إشعار مالك النظام
          await createNotification({
            type: "assignment",
            title: `تعيين موظف`,
            message: `تم تعيين التذكرة ${ticket?.ticketNumber} إلى ${data.assignedEmployeeName ?? 'موظف'}`,
            ticketId: id,
          });
          // إشعار الموظف نفسه
          await createEmployeeNotification({
            employeeId: data.assignedEmployeeId,
            ticketId: id,
            ticketNumber: ticket?.ticketNumber ?? `#${id}`,
            ticketTitle: ticket?.title ?? 'طلب جديد',
            message: `تم تعيينك لمعالجة التذكرة ${ticket?.ticketNumber ?? `#${id}`}: "${ticket?.title ?? ''}"`,
          });
          // إشعار المالك عبر النظام
          await notifyOwner({
            title: `تعيين تذكرة لموظف`,
            content: `تم تعيين التذكرة ${ticket?.ticketNumber} بعنوان "${ticket?.title}" إلى الموظف ${data.assignedEmployeeName ?? ''}`,
          });
        }
        return ticket;
      }),

    addComment: publicProcedure
      .input(z.object({
        ticketId: z.number(),
        content: z.string().min(1),
        authorName: z.string().optional(),
        isInternal: z.boolean().default(false),
      }))
      .mutation(({ input }) => addTicketComment(input)),
  }),

  // ─── Dashboard ─────────────────────────────────────────────────────────────
  dashboard: router({
    stats: publicProcedure.query(() => getDashboardStats()),
  }),

  // ─── Notifications ─────────────────────────────────────────────────────────
  notifications: router({
    list: publicProcedure
      .input(z.object({ unreadOnly: z.boolean().default(false) }).optional())
      .query(({ input }) => getNotifications(input?.unreadOnly)),

    markRead: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => markNotificationRead(input.id)),

    markAllRead: publicProcedure.mutation(() => markAllNotificationsRead()),
  }),

  // ─── SLA ───────────────────────────────────────────────────────────────────
  // --- Departments & Branches ---
  departments: router({
    list: publicProcedure.query(() => getDepartments()),
    create: publicProcedure
      .input(z.object({ name: z.string().min(1), description: z.string().optional() }))
      .mutation(({ input }) => createDepartment({ name: input.name, description: input.description })),
    update: publicProcedure
      .input(z.object({ id: z.number(), name: z.string().min(1).optional(), description: z.string().optional() }))
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return updateDepartment(id, data);
      }),
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => deleteDepartment(input.id)),
  }),

  branches: router({
    list: publicProcedure.query(() => getBranches()),
    create: publicProcedure
      .input(z.object({ name: z.string().min(1), city: z.string().optional(), address: z.string().optional() }))
      .mutation(({ input }) => createBranch(input)),
  }),

  sla: router({
    rules: publicProcedure.query(() => getSlaRules()),
  }),

  // ─── Employees ────────────────────────────────────────────────────────────────
  employees: router({
    list: publicProcedure
      .input(z.object({ departmentId: z.number().optional() }).optional())
      .query(({ input }) => getEmployees(input?.departmentId)),
    byId: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => getEmployeeById(input.id)),
    stats: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => getEmployeeTicketStats(input.id)),
    create: publicProcedure
      .input(z.object({
        name: z.string().min(1),
        phone: z.string().optional(),
        email: z.string().optional(),
        role: z.string().optional(),
        departmentId: z.number().optional(),
      }))
      .mutation(({ input }) => createEmployee(input)),
    update: publicProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
        role: z.string().optional(),
        departmentId: z.number().optional(),
      }))
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return updateEmployee(id, data);
      }),
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => deleteEmployee(input.id)),
    // إشعارات الموظف
    notifications: publicProcedure
      .input(z.object({ employeeId: z.number() }))
      .query(({ input }) => getEmployeeNotifications(input.employeeId)),
    unreadCount: publicProcedure
      .input(z.object({ employeeId: z.number() }))
      .query(({ input }) => getEmployeeUnreadCount(input.employeeId)),
    markRead: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => markEmployeeNotificationRead(input.id)),
    markAllRead: publicProcedure
      .input(z.object({ employeeId: z.number() }))
      .mutation(({ input }) => markAllEmployeeNotificationsRead(input.employeeId)),
  }),

  // ─── Reports ───────────────────────────────────────────────────────────────
  reports: router({
    data: publicProcedure
      .input(z.object({
        from: z.string(),
        to: z.string(),
      }))
      .query(({ input }) => getReportData(new Date(input.from), new Date(input.to))),
  }),

  // ─── AI Assistant ──────────────────────────────────────────────────────────
  ai: router({
    chat: publicProcedure
      .input(z.object({
        message: z.string(),
        context: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `أنت مساعد ذكي متخصص في دعم عملاء شركة "عبدالله مبارك السبيعي للمخبوزات". 
مهامك:
1. الإجابة على استفسارات العملاء باللغة العربية
2. تصنيف الطلبات (شكوى، طلب، استفسار، اقتراح)
3. اقتراح ردود مناسبة
4. تحليل البيانات التشغيلية
5. تقديم توصيات لتحسين الخدمة

كن ودوداً ومحترفاً ومختصراً في ردودك.
${input.context ? `السياق الحالي: ${input.context}` : ""}`,
            },
            { role: "user", content: input.message },
          ],
        });
        const content = response.choices[0]?.message?.content;
        const reply = typeof content === "string" ? content : "عذراً، لم أتمكن من معالجة طلبك.";
        return { reply };
      }),

    classifyTicket: publicProcedure
      .input(z.object({ title: z.string(), description: z.string().optional() }))
      .mutation(async ({ input }) => {
        // Fetch departments to include in prompt
        const depts = await getDepartments();
        const deptList = depts.map((d) => `${d.id}:${d.name}`).join(", ");
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: `صنّف هذه التذكرة لشركة مخبوزات وأعد JSON فقط بهذا الشكل:
{"category": "complaint|request|inquiry|suggestion|other", "priority": "urgent|high|medium|low", "departmentId": <رقم القسم المناسب أو null>, "suggestedReply": "رد مقترح بالعربية", "summary": "ملخص قصير"}
الأقسام المتاحة: ${deptList || "لا توجد أقسام"}`,
            },
            { role: "user", content: `العنوان: ${input.title}\nالوصف: ${input.description ?? ""}` },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "ticket_classification",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  category: { type: "string" },
                  priority: { type: "string" },
                  departmentId: { type: ["number", "null"] },
                  suggestedReply: { type: "string" },
                  summary: { type: "string" },
                },
                required: ["category", "priority", "departmentId", "suggestedReply", "summary"],
                additionalProperties: false,
              },
            },
          },
        });
        const rawContent = response.choices[0]?.message?.content;
        const content = typeof rawContent === "string" ? rawContent : null;
        if (!content) return null;
        try { return JSON.parse(content); } catch { return null; }
      }),
  }),
});

export type AppRouter = typeof appRouter;
