/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Versioned API base. Unset → "/api/v1" (same-origin, proxied). See src/config/env.ts. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
