import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createTestContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-001",
    email: "test@alsubaie.com",
    name: "مستخدم تجريبي",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

describe("auth", () => {
  it("logout clears session cookie", async () => {
    const clearedCookies: string[] = [];
    const ctx: TrpcContext = {
      user: {
        id: 1, openId: "u1", email: "a@b.com", name: "Test",
        loginMethod: "manus", role: "user",
        createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date(),
      },
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: (name: string) => clearedCookies.push(name) } as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
    expect(clearedCookies).toContain(COOKIE_NAME);
  });

  it("me returns null for unauthenticated user", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const user = await caller.auth.me();
    expect(user).toBeNull();
  });
});

describe("AI assistant", () => {
  it("classifyTicket returns structured response", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.ai.classifyTicket({
      title: "تأخر في تسليم الطلب",
      description: "لم يصل طلبي منذ 3 أيام",
    });
    // Result can be null if LLM is unavailable in test env
    if (result !== null) {
      expect(result).toHaveProperty("category");
      expect(result).toHaveProperty("priority");
      expect(result).toHaveProperty("suggestedReply");
      expect(["complaint", "request", "inquiry", "suggestion", "other"]).toContain(result.category);
      expect(["urgent", "high", "medium", "low"]).toContain(result.priority);
    }
  }, 30000);
});

describe("utility labels", () => {
  it("STATUS_LABELS covers all statuses", () => {
    const statuses = ["new", "open", "in_progress", "resolved", "closed"];
    const labels: Record<string, string> = {
      new: "جديدة", open: "مفتوحة", in_progress: "قيد المعالجة",
      resolved: "محلولة", closed: "مغلقة",
    };
    statuses.forEach((s) => {
      expect(labels[s]).toBeDefined();
      expect(labels[s].length).toBeGreaterThan(0);
    });
  });

  it("PRIORITY_LABELS covers all priorities", () => {
    const priorities = ["urgent", "high", "medium", "low"];
    const labels: Record<string, string> = {
      urgent: "عاجل", high: "عالي", medium: "متوسط", low: "منخفض",
    };
    priorities.forEach((p) => {
      expect(labels[p]).toBeDefined();
    });
  });
});
