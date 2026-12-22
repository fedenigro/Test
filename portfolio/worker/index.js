// Serves the site from the ASSETS KV namespace (filled by deploy.py).
// Clean URLs: /about -> about.html, unknown paths -> 404.html.
// Files stored under "private/" are served at their normal address, but only after
// the visitor enters the password (the PASSWORD secret, set by deploy.py).
const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
  svg: "image/svg+xml", ico: "image/x-icon", pdf: "application/pdf", mp4: "video/mp4", txt: "text/plain; charset=utf-8",
};

const COOKIE = "case_access";
const normal = (s) => s.trim().toLowerCase();

async function hmac(secret, text) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function same(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return diff === 0;
}

// The cookie changes when the password does, so a new password locks everyone out again.
async function unlocked(request, env) {
  if (!env.PASSWORD) return false;
  const found = new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`).exec(request.headers.get("cookie") || "");
  return !!found && same(found[1], await hmac(normal(env.PASSWORD), "unlocked"));
}

async function gate(env, status, error) {
  const html = (await env.ASSETS.get("locked.html", "text")) || "Private";
  return new Response(html.replace("<!--error-->", error ? `<p class="error" role="alert">${error}</p>` : ""), {
    status,
    headers: { "content-type": TYPES.html, "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.startsWith("www.") && !env.PREVIEW) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    let path = decodeURIComponent(url.pathname);
    if (path.length > 1 && path.endsWith("/")) {
      url.pathname = path.replace(/\/+$/, "");
      return Response.redirect(url.toString(), 301);
    }
    if (path.endsWith(".html")) {
      url.pathname = path === "/index.html" ? "/" : path.slice(0, -5);
      return Response.redirect(url.toString(), 301);
    }
    let key = path === "/" ? "index.html" : path.slice(1);
    if (!key.split("/").pop().includes(".")) key += ".html";

    // These are only reachable through the password check below.
    const hidden = key.startsWith("private/") || key === "locked.html";
    let status = 200;
    let body = hidden ? null : await env.ASSETS.get(key, "arrayBuffer");
    let isPrivate = false;
    if (body === null && !hidden) {
      body = await env.ASSETS.get("private/" + key, "arrayBuffer");
      isPrivate = body !== null;
    }
    if (request.method === "POST" && isPrivate && key.endsWith(".html")) {
      const typed = String((await request.formData().catch(() => new FormData())).get("password") || "");
      if (!env.PASSWORD || !same(await hmac("check", normal(typed)), await hmac("check", normal(env.PASSWORD)))) {
        return gate(env, 401, "That password didn’t work. Check it and try again.");
      }
      const token = await hmac(normal(env.PASSWORD), "unlocked");
      return new Response(null, { status: 303, headers: {
        location: url.pathname, "cache-control": "no-store",
        "set-cookie": `${COOKIE}=${token}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
      } });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }
    if (isPrivate && !(await unlocked(request, env))) {
      if (key.endsWith(".html")) return gate(env, 401, "");
      return new Response("Private", { status: 401, headers: { "cache-control": "no-store" } });
    }
    if (body === null) {
      key = "404.html";
      status = 404;
      body = await env.ASSETS.get(key, "arrayBuffer");
    }
    const ext = key.split(".").pop().toLowerCase();
    // Safari only plays video from servers that answer byte ranges.
    const total = body.byteLength;
    const range = status === 200 && /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
    const extra = { "accept-ranges": "bytes" };
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, total - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
      if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${total}` } });
      body = body.slice(start, end + 1);
      status = 206;
      extra["content-range"] = `bytes ${start}-${end}/${total}`;
    }
    return new Response(request.method === "HEAD" ? null : body, {
      status,
      headers: {
        ...extra,
        "content-type": TYPES[ext] || "application/octet-stream",
        "cache-control": env.PREVIEW || isPrivate ? "private, no-store"
          : ext === "html" ? "public, max-age=300" : "public, max-age=86400",
        // keep the preview and private pages out of search engines
        ...(env.PREVIEW || isPrivate ? { "x-robots-tag": "noindex, nofollow" } : {}),
      },
    });
  },
};
