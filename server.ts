import express from "express";
import path from "path";
import { createApiApp } from "./serverApp.js";

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = createApiApp();

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    const aiReady = Boolean(process.env.GEMINI_API_KEY?.trim());
    console.log(`NSRIT EMS Server running on http://0.0.0.0:${PORT} (aiConfigured=${aiReady})`);
  });
}

startServer();
