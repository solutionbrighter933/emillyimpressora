import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type Server } from "node:http";

import express, { type Express } from "express";
import runApp from "./app";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function serveStatic(app: Express, _server: Server) {
  const distPath = path.resolve(__dirname, "public");

  console.log(`[startup] Looking for static files in: ${distPath}`);

  if (!fs.existsSync(distPath)) {
    console.error(`[startup] ERROR: Build directory not found: ${distPath}`);
    console.error(`[startup] Current directory: ${process.cwd()}`);
    console.error(`[startup] __dirname: ${__dirname}`);
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  console.log(`[startup] Static files directory found successfully`);

  app.use(express.static(distPath));

  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}

(async () => {
  try {
    console.log(`[startup] Starting production server...`);
    console.log(`[startup] NODE_ENV: ${process.env.NODE_ENV}`);
    console.log(`[startup] PORT: ${process.env.PORT || '5000 (default)'}`);
    
    const hasStripeKeys = !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PUBLISHABLE_KEY);
    const hasReplitConnectors = !!process.env.REPLIT_CONNECTORS_HOSTNAME;
    console.log(`[startup] Stripe env vars available: ${hasStripeKeys}`);
    console.log(`[startup] Replit Connectors available: ${hasReplitConnectors}`);
    console.log(`[startup] PIXGO_API_KEY available: ${!!process.env.PIXGO_API_KEY}`);

    await runApp(serveStatic);
    
    console.log(`[startup] Server started successfully!`);
  } catch (error) {
    console.error(`[startup] FATAL ERROR during server initialization:`, error);
    process.exit(1);
  }
})();
