import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // File upload endpoint for ticket attachments
  app.post("/api/upload", async (req, res) => {
    try {
      const { fileData, fileName, mimeType } = req.body as { fileData: string; fileName: string; mimeType: string };
      if (!fileData || !fileName) {
        res.status(400).json({ error: "Missing file data" });
        return;
      }
      // Validate mime type
      const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowedTypes.includes(mimeType)) {
        res.status(400).json({ error: "Invalid file type" });
        return;
      }
      // Convert base64 to buffer
      const base64Data = fileData.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");
      // Check size (5MB limit)
      if (buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: "File too large" });
        return;
      }
      const { storagePut } = await import("../storage");
      const key = `ticket-attachments/${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { url } = await storagePut(key, buffer, mimeType);
      res.json({ url, key });
    } catch (err) {
      console.error("Upload error:", err);
      res.status(500).json({ error: "Upload failed" });
    }
  });
  // ─── WhatsApp Webhook (Green API) ──────────────────────────────────────────
  app.post("/api/whatsapp/webhook", async (req, res) => {
    res.status(200).json({ ok: true }); // Respond immediately to Green API
    try {
      const { processIncomingWebhook } = await import("../whatsapp");
      await processIncomingWebhook(req.body as Record<string, unknown>);
    } catch (err) {
      console.error("[WhatsApp Webhook] Error:", err);
    }
  });

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
