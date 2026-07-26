import { eq, desc, and, or, like, sql, count, gte, lte, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser, users,
  customers, InsertCustomer,
  tickets, InsertTicket,
  ticketComments, InsertTicketComment,
  slaRules,
  notifications,
  departments, InsertDepartment,
  branches, InsertBranch,
  employees, InsertEmployee,
  employeeNotifications, InsertEmployeeNotification,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ───────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  textFields.forEach((field) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  });
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Departments ─────────────────────────────────────────────────────────────
export async function getDepartments() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(departments).where(eq(departments.isActive, true)).orderBy(departments.name);
}

export async function createDepartment(data: InsertDepartment) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(departments).values(data);
  const result = await db.select().from(departments).orderBy(desc(departments.id)).limit(1);
  return result[0];
}

export async function updateDepartment(id: number, data: Partial<InsertDepartment>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(departments).set(data).where(eq(departments.id, id));
  const result = await db.select().from(departments).where(eq(departments.id, id)).limit(1);
  return result[0];
}

export async function deleteDepartment(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Soft delete: mark as inactive
  await db.update(departments).set({ isActive: false }).where(eq(departments.id, id));
  return { success: true };
}

// ─── Branches ────────────────────────────────────────────────────────────────
export async function getBranches() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(branches).where(eq(branches.isActive, true)).orderBy(branches.name);
}

export async function createBranch(data: InsertBranch) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(branches).values(data);
  const result = await db.select().from(branches).orderBy(desc(branches.id)).limit(1);
  return result[0];
}


// ─── Employees ────────────────────────────────────────────────────────────────
export async function getEmployees(departmentId?: number) {
  const db = await getDb();
  if (!db) return [];
  if (departmentId) {
    return db.select().from(employees).where(and(eq(employees.isActive, true), eq(employees.departmentId, departmentId))).orderBy(employees.name);
  }
  return db.select().from(employees).where(eq(employees.isActive, true)).orderBy(employees.name);
}

export async function getEmployeeById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(employees).where(eq(employees.id, id)).limit(1);
  return result[0];
}

export async function createEmployee(data: InsertEmployee) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(employees).values(data);
  const result = await db.select().from(employees).orderBy(desc(employees.id)).limit(1);
  return result[0];
}

export async function updateEmployee(id: number, data: Partial<InsertEmployee>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(employees).set(data).where(eq(employees.id, id));
  const result = await db.select().from(employees).where(eq(employees.id, id)).limit(1);
  return result[0];
}

export async function deleteEmployee(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(employees).set({ isActive: false }).where(eq(employees.id, id));
  return { success: true };
}

export async function getEmployeeTicketStats(employeeId: number) {
  const db = await getDb();
  if (!db) return { total: 0, open: 0, resolved: 0 };
  const [total] = await db.select({ cnt: count() }).from(tickets).where(eq(tickets.assignedEmployeeId, employeeId));
  const [open] = await db.select({ cnt: count() }).from(tickets).where(and(eq(tickets.assignedEmployeeId, employeeId), eq(tickets.status, "open")));
  const [inProg] = await db.select({ cnt: count() }).from(tickets).where(and(eq(tickets.assignedEmployeeId, employeeId), eq(tickets.status, "in_progress")));
  const [resolved] = await db.select({ cnt: count() }).from(tickets).where(and(eq(tickets.assignedEmployeeId, employeeId), eq(tickets.status, "resolved")));
  return { total: total?.cnt ?? 0, open: (open?.cnt ?? 0) + (inProg?.cnt ?? 0), resolved: resolved?.cnt ?? 0 };
}

// ─── Customers ───────────────────────────────────────────────────────────────
export async function getCustomers(search?: string) {
  const db = await getDb();
  if (!db) return [];
  if (search) {
    return db.select().from(customers)
      .where(or(like(customers.name, `%${search}%`), like(customers.phone, `%${search}%`), like(customers.email, `%${search}%`)))
      .orderBy(desc(customers.createdAt));
  }
  return db.select().from(customers).orderBy(desc(customers.createdAt));
}

export async function getCustomerById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  return result[0];
}

export async function createCustomer(data: InsertCustomer) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(customers).values(data);
  const result = await db.select().from(customers).orderBy(desc(customers.id)).limit(1);
  return result[0];
}

export async function updateCustomer(id: number, data: Partial<InsertCustomer>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(customers).set(data).where(eq(customers.id, id));
  return getCustomerById(id);
}

// ─── Tickets ─────────────────────────────────────────────────────────────────
export async function generateTicketNumber(): Promise<string> {
  const db = await getDb();
  if (!db) return `TKT-${Date.now()}`;
  const year = new Date().getFullYear();
  const result = await db.select({ cnt: count() }).from(tickets);
  const num = (result[0]?.cnt ?? 0) + 1;
  return `TKT-${year}-${String(num).padStart(3, "0")}`;
}

export async function getTickets(filters?: {
  status?: string; priority?: string; category?: string; channel?: string; search?: string;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.status) conditions.push(eq(tickets.status, filters.status as any));
  if (filters?.priority) conditions.push(eq(tickets.priority, filters.priority as any));
  if (filters?.category) conditions.push(eq(tickets.category, filters.category as any));
  if (filters?.channel) conditions.push(eq(tickets.channel, filters.channel as any));
  if (filters?.search) conditions.push(or(like(tickets.title, `%${filters.search}%`), like(tickets.ticketNumber, `%${filters.search}%`)));
  const rows = conditions.length > 0
    ? await db.select().from(tickets).where(and(...conditions)).orderBy(desc(tickets.createdAt))
    : await db.select().from(tickets).orderBy(desc(tickets.createdAt));
  // Enrich with customer, department, branch info
  const allCustomers = await db.select().from(customers);
  const allDepts = await db.select().from(departments);
  const allBranches = await db.select().from(branches);
  const custMap = new Map(allCustomers.map((c) => [c.id, c]));
  const deptMap = new Map(allDepts.map((d) => [d.id, d]));
  const branchMap = new Map(allBranches.map((b) => [b.id, b]));
  return rows.map((t) => ({
    ...t,
    customer: t.customerId ? custMap.get(t.customerId) : null,
    department: t.departmentId ? deptMap.get(t.departmentId) : null,
    branch: t.branchId ? branchMap.get(t.branchId) : null,
  }));
}

export async function getTicketById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(tickets).where(eq(tickets.id, id)).limit(1);
  if (!result[0]) return undefined;
  const ticket = result[0];
  const customer = ticket.customerId ? await getCustomerById(ticket.customerId) : null;
  const comments = await db.select().from(ticketComments).where(eq(ticketComments.ticketId, id)).orderBy(ticketComments.createdAt);
  const deptResult = ticket.departmentId ? await db.select().from(departments).where(eq(departments.id, ticket.departmentId)).limit(1) : [];
  const branchResult = ticket.branchId ? await db.select().from(branches).where(eq(branches.id, ticket.branchId)).limit(1) : [];
  return { ...ticket, customer, comments, department: deptResult[0] ?? null, branch: branchResult[0] ?? null };
}

export async function createTicket(data: InsertTicket) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Calculate SLA deadline
  const slaResult = await db.select().from(slaRules).where(and(eq(slaRules.priority, data.priority as any), eq(slaRules.isActive, true))).limit(1);
  let slaDeadline: Date | undefined;
  if (slaResult[0]) {
    slaDeadline = new Date(Date.now() + slaResult[0].resolutionTimeHours * 3600 * 1000);
  }
  const ticketNumber = await generateTicketNumber();
  await db.insert(tickets).values({ ...data, ticketNumber, slaDeadline });
  const result = await db.select().from(tickets).where(eq(tickets.ticketNumber, ticketNumber)).limit(1);
  return result[0];
}

export async function updateTicket(id: number, data: Partial<InsertTicket>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const updates: Partial<InsertTicket> = { ...data };
  if (data.status === "resolved" && !data.resolvedAt) updates.resolvedAt = new Date();
  if (data.status === "closed" && !data.closedAt) updates.closedAt = new Date();
  await db.update(tickets).set(updates).where(eq(tickets.id, id));
  return getTicketById(id);
}

export async function addTicketComment(data: InsertTicketComment) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(ticketComments).values(data);
  const result = await db.select().from(ticketComments).orderBy(desc(ticketComments.id)).limit(1);
  return result[0];
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return null;
  const [total] = await db.select({ cnt: count() }).from(tickets);
  const [newT] = await db.select({ cnt: count() }).from(tickets).where(eq(tickets.status, "new"));
  const [open] = await db.select({ cnt: count() }).from(tickets).where(eq(tickets.status, "open"));
  const [inProg] = await db.select({ cnt: count() }).from(tickets).where(eq(tickets.status, "in_progress"));
  const [resolved] = await db.select({ cnt: count() }).from(tickets).where(eq(tickets.status, "resolved"));
  const [closed] = await db.select({ cnt: count() }).from(tickets).where(eq(tickets.status, "closed"));
  const [breached] = await db.select({ cnt: count() }).from(tickets).where(eq(tickets.slaBreached, true));
  const [totalCust] = await db.select({ cnt: count() }).from(customers);
  // Avg resolution time for resolved tickets (in hours)
  const resolvedTickets = await db.select().from(tickets).where(and(eq(tickets.status, "resolved")));
  let avgResolutionHours = 0;
  if (resolvedTickets.length > 0) {
    const totalMs = resolvedTickets.reduce((acc, t) => {
      if (t.resolvedAt) return acc + (t.resolvedAt.getTime() - t.createdAt.getTime());
      return acc;
    }, 0);
    avgResolutionHours = Math.round(totalMs / resolvedTickets.length / 3600000 * 10) / 10;
  }
  // By category
  const byCategory = await db.select({ category: tickets.category, cnt: count() }).from(tickets).groupBy(tickets.category);
  // By channel
  const byChannel = await db.select({ channel: tickets.channel, cnt: count() }).from(tickets).groupBy(tickets.channel);
  // By priority
  const byPriority = await db.select({ priority: tickets.priority, cnt: count() }).from(tickets).groupBy(tickets.priority);
  // Recent 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const recentTickets = await db.select().from(tickets).where(gte(tickets.createdAt, sevenDaysAgo)).orderBy(desc(tickets.createdAt));
  return {
    total: total?.cnt ?? 0,
    new: newT?.cnt ?? 0,
    open: open?.cnt ?? 0,
    inProgress: inProg?.cnt ?? 0,
    resolved: resolved?.cnt ?? 0,
    closed: closed?.cnt ?? 0,
    slaBreached: breached?.cnt ?? 0,
    totalCustomers: totalCust?.cnt ?? 0,
    avgResolutionHours,
    byCategory,
    byChannel,
    byPriority,
    recentTickets,
  };
}

// ─── Notifications ────────────────────────────────────────────────────────────
export async function getNotifications(unreadOnly = false) {
  const db = await getDb();
  if (!db) return [];
  if (unreadOnly) return db.select().from(notifications).where(eq(notifications.isRead, false)).orderBy(desc(notifications.createdAt));
  return db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(50);
}

export async function markNotificationRead(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
}

export async function markAllNotificationsRead() {
  const db = await getDb();
  if (!db) return;
  await db.update(notifications).set({ isRead: true });
}

export async function createNotification(data: { type: any; title: string; message: string; ticketId?: number }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(notifications).values(data);
}

// ─── SLA Rules ────────────────────────────────────────────────────────────────
export async function getSlaRules() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(slaRules).orderBy(slaRules.id);
}

// ─── Reports ─────────────────────────────────────────────────────────────────
export async function getReportData(from: Date, to: Date) {
  const db = await getDb();
  if (!db) return null;
  const allTickets = await db.select().from(tickets).where(and(gte(tickets.createdAt, from), lte(tickets.createdAt, to)));
  const resolvedInRange = allTickets.filter((t) => t.status === "resolved" || t.status === "closed");
  const avgRating = resolvedInRange.filter((t) => t.satisfactionRating).reduce((acc, t, _, arr) => acc + (t.satisfactionRating ?? 0) / arr.length, 0);
  // Avg resolution hours
  let avgResolutionHours = 0;
  const withResolution = resolvedInRange.filter((t) => t.resolvedAt);
  if (withResolution.length > 0) {
    const totalMs = withResolution.reduce((acc, t) => acc + (t.resolvedAt!.getTime() - t.createdAt.getTime()), 0);
    avgResolutionHours = Math.round(totalMs / withResolution.length / 3600000 * 10) / 10;
  }
  // Daily counts
  const dailyMap = new Map<string, number>();
  allTickets.forEach((t) => {
    const day = t.createdAt.toISOString().split("T")[0];
    dailyMap.set(day, (dailyMap.get(day) ?? 0) + 1);
  });
  const daily = Array.from(dailyMap.entries()).sort().map(([date, cnt]) => ({ date, cnt }));
  return {
    summary: {
      total: allTickets.length,
      resolved: resolvedInRange.length,
      resolutionRate: allTickets.length > 0 ? Math.round(resolvedInRange.length / allTickets.length * 100) : 0,
      avgSatisfaction: Math.round(avgRating * 10) / 10,
      avgResolutionHours,
      slaBreached: allTickets.filter((t) => t.slaBreached).length,
    },
    byStatus: ["new","open","in_progress","resolved","closed"].map((s) => ({ status: s, cnt: allTickets.filter((t) => t.status === s).length })),
    byCategory: ["complaint","request","inquiry","suggestion","other"].map((c) => ({ category: c, cnt: allTickets.filter((t) => t.category === c).length })),
    byChannel: ["whatsapp","email","web_form","phone","other"].map((ch) => ({ channel: ch, cnt: allTickets.filter((t) => t.channel === ch).length })),
    byPriority: ["urgent","high","medium","low"].map((p) => ({ priority: p, cnt: allTickets.filter((t) => t.priority === p).length })),
    daily,
  };
}

// ─── Employee Notifications ────────────────────────────────────────────────────

export async function createEmployeeNotification(data: InsertEmployeeNotification) {
  const db = await getDb();
  if (!db) return;
  await db.insert(employeeNotifications).values(data);
}

export async function getEmployeeNotifications(employeeId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(employeeNotifications)
    .where(eq(employeeNotifications.employeeId, employeeId))
    .orderBy(desc(employeeNotifications.createdAt))
    .limit(50);
}

export async function getEmployeeUnreadCount(employeeId: number) {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ cnt: count() })
    .from(employeeNotifications)
    .where(
      and(
        eq(employeeNotifications.employeeId, employeeId),
        eq(employeeNotifications.isRead, false)
      )
    );
  return rows[0]?.cnt ?? 0;
}

export async function markEmployeeNotificationRead(id: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(employeeNotifications)
    .set({ isRead: true })
    .where(eq(employeeNotifications.id, id));
}

export async function markAllEmployeeNotificationsRead(employeeId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(employeeNotifications)
    .set({ isRead: true })
    .where(eq(employeeNotifications.employeeId, employeeId));
}
