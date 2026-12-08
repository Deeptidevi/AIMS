// Vercel Function: same-origin proxy from the deployed frontend to the Express backend.
//
// vercel.json rewrites /api/v1/* and /api/health here. The backend address is read at
// RUNTIME from the BACKEND_ORIGIN environment variable (Vercel → Project → Settings →
// Environment Variables), e.g. BACKEND_ORIGIN=https://aim-backend.example.com
//
// Why a proxy: the backend authenticates with an HTTP-only session cookie. Proxying keeps
// that cookie first-party on the frontend domain, so it is not blocked as a third-party
// cookie, and the backend URL never has to be baked into the browser bundle.
//
// Backend requirements when deployed behind this proxy:
//   NODE_ENV=production, COOKIE_SECURE=true, COOKIE_SAME_SITE=lax,
//   CORS_ORIGINS / FRONTEND_URL must include this Vercel site's https:// origin.

const PATH_PARAM = "__aim_path";
const HOP_BY_HOP = new Set([
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer",
  "transfer-encoding", "upgrade", "host", "content-length",
]);

function errorResponse(status, code, message) {
  return new Response(JSON.stringify({ success: false, error: { code, message } }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

async function proxy(request) {
  const backendOrigin = (process.env.BACKEND_ORIGIN ?? "").trim().replace(/\/+$/, "");
  if (!/^https?:\/\/[^/]+$/i.test(backendOrigin)) {
    return errorResponse(503, "BACKEND_NOT_CONFIGURED",
      "BACKEND_ORIGIN is not set to a valid origin (e.g. https://api.example.com) in the Vercel project environment.");
  }

  const incoming = new URL(request.url);
  const subPath = (incoming.searchParams.get(PATH_PARAM) ?? "").replace(/^\/+/, "");
  if (subPath.split("/").some((seg) => seg === ".." || seg === ".")) {
    return errorResponse(400, "INVALID_PATH", "Invalid API path");
  }
  incoming.searchParams.delete(PATH_PARAM);
  const query = incoming.searchParams.toString();
  const target = `${backendOrigin}/api/${subPath}${query ? `?${query}` : ""}`;

  const headers = new Headers();
  for (const [key, value] of request.headers) {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value);
  }
  headers.set("x-forwarded-host", incoming.host);
  headers.set("x-forwarded-proto", incoming.protocol.replace(":", ""));

  const hasBody = !["GET", "HEAD"].includes(request.method);
  let upstream;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      duplex: hasBody ? "half" : undefined,
      redirect: "manual",
    });
  } catch {
    return errorResponse(502, "BACKEND_UNREACHABLE", "The API server could not be reached.");
  }

  const responseHeaders = new Headers(upstream.headers);
  // fetch() already decoded the body; drop encoding/length so the browser does not decode twice.
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");
  for (const h of HOP_BY_HOP) responseHeaders.delete(h);

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const HEAD = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
