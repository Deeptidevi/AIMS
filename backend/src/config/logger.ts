import pino from "pino";
import { getEnv } from "./env.js";

export function createLogger() {
  const env = getEnv();

  return pino({
    level: env.NODE_ENV === "test" ? "silent" : env.LOG_LEVEL,
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "res.headers['set-cookie']",
        "*.password",
        "*.passwordHash",
        "*.token",
        "*.tokenHash",
      ],
      censor: "[REDACTED]",
    },
    base: {
      service: "aim-sales-journey-backend",
      env: env.NODE_ENV,
    },
  });
}

export const logger = createLogger();
