import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "@playwright/test";

// Load .env without printing secrets
const envFile = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && match[1] && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

const E2E_BACKEND_PORT = "4019";
const E2E_FRONTEND_PORT = "5179";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: {
    timeout: 25_000,
  },
  use: {
    baseURL: `http://localhost:${E2E_FRONTEND_PORT}`,
    trace: "on-first-retry",
  },
  webServer: [
    {
      command: "node backend/dist/server.js",
      url: `http://localhost:${E2E_BACKEND_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        PORT: E2E_BACKEND_PORT,
        FRONTEND_URL: `http://localhost:${E2E_FRONTEND_PORT}`,
        CORS_ORIGINS: `http://localhost:${E2E_FRONTEND_PORT}`,
      },
    },
    {
      command: `cmd /c "cd frontend && .\\node_modules\\.bin\\vite.cmd --port ${E2E_FRONTEND_PORT} --strictPort"`,
      url: `http://localhost:${E2E_FRONTEND_PORT}`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        ...process.env,
        VITE_API_BASE_URL: "/api/v1",
        VITE_API_PROXY_TARGET: `http://localhost:${E2E_BACKEND_PORT}`,
      },
    },
  ],
});
