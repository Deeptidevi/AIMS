/**
 * Single source of truth for frontend environment configuration.
 *
 * Vite exposes only VITE_* variables, inlined at build time from frontend/.env* files
 * or the build environment (e.g. Vercel Project → Settings → Environment Variables).
 * Never put secrets here: everything in this module ships to the browser.
 *
 * VITE_API_BASE_URL
 *   - unset / "/api/v1" (recommended): same-origin calls. In local dev the Vite proxy
 *     forwards /api to VITE_API_PROXY_TARGET; on Vercel the api/backend.js function
 *     forwards /api to the BACKEND_ORIGIN set at runtime. Session cookies stay first-party.
 *   - "https://api.example.com/api/v1": direct cross-origin calls. The backend then needs
 *     CORS_ORIGINS to include this site, COOKIE_SECURE=true and COOKIE_SAME_SITE=none.
 */
const DEFAULT_API_BASE_URL = "/api/v1";

function resolveApiBaseUrl(raw: string | undefined): string {
  const value = (raw ?? "").trim();
  if (!value) return DEFAULT_API_BASE_URL;
  if (value.startsWith("/") || /^https?:\/\//i.test(value)) return value.replace(/\/+$/, "");
  console.error(
    `[env] Ignoring invalid VITE_API_BASE_URL "${value}" (must be an absolute http(s) URL or a path starting with "/"). Using ${DEFAULT_API_BASE_URL}.`,
  );
  return DEFAULT_API_BASE_URL;
}

/** Versioned API base, e.g. "/api/v1" or "https://api.example.com/api/v1" (no trailing slash). */
export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

/** Unversioned API root used for health checks, e.g. "/api". */
export const API_ROOT_URL = API_BASE_URL.replace(/\/v\d+$/, "");
