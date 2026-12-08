import type { AuthenticatedContext } from "./auth.js";

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      clientIp: string | null;
      auth?: AuthenticatedContext;
    }
  }
}

export {};
