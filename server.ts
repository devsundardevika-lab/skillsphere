import express from "express";
import path from "path";
import { createServer as createHTTPServer } from "http";
import apiRoutes from "./server/routes/apiRoutes";
import { setupSocketIO } from "./server/socket";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  // Body parser limit
  app.use(express.json({ limit: "500mb" }));
  app.use(express.urlencoded({ limit: "500mb", extended: true }));

  // Serve uploaded materials statically
  const uploadsPath = path.join(process.cwd(), "public", "uploads");
  app.use("/uploads", express.static(uploadsPath));

  // Mount MVC API Routes
  app.use("/api", apiRoutes);

  // Create standard HTTP server wrapping Express
  const httpServer = createHTTPServer(app);

  // Initialize Socket.io Chat, Peer Presence & Broadcasts
  const io = setupSocketIO(httpServer);
  app.set("io", io);

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev middleware seamlessly mounted.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving production static built assets from /dist.");
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[SkillSphere] Running live at: http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Critical server boot failure:", err);
});
