/**
 * 247 App Store API — Cloudflare Worker
 * GitHub App user-token broker for the single owner account.
 */
const OWNER = "Vodanhhp";
const REPO = "247-App-Store";
const BRANCH = "main";
const SESSION_TTL = 60 * 60 * 24 * 30;
const MAX_UPLOAD_BYTES = 95 * 1024 * 1024;

function cors(origin, env) {
  const allowed = env.SITE_ORIGIN || "https://vodanhhp.github.io";
  if (origin !== allowed) return {};
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
  });
}
function randomId(bytes = 32) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function b64utf(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function decodeB64(s) {
  const bin = atob(s.replace(/\n/g, ""));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
async function gh(path, token, options = {}) {
  const r = await fetch("https://api.github.com" + path, {
    ...options,
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "247-App-Store",
      ...(options.headers || {})
    }
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.message || ("GitHub API " + r.status));
  return data;
}
async function refreshToken(env, s) {
  if (!s.refresh_token || (s.refresh_exp && s.refresh_exp < Date.now())) {
    throw new Error("Phiên GitHub đã hết hạn. Hãy đăng nhập lại.");
  }
  const r = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Accept": "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: s.refresh_token
    })
  });
  const d = await r.json();
  if (!r.ok || !d.access_token) throw new Error("Không thể làm mới phiên GitHub. Hãy đăng nhập lại.");
  s.token = d.access_token;
  s.access_exp = Date.now() + ((d.expires_in || 28800) * 1000);
  if (d.refresh_token) s.refresh_token = d.refresh_token;
  if (d.refresh_token_expires_in) s.refresh_exp = Date.now() + (d.refresh_token_expires_in * 1000);
  return s;
}
async function getSession(request, env) {
  const h = request.headers.get("Authorization") || "";
  const id = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!id) return null;
  const raw = await env.SESSIONS.get("s:" + id);
  if (!raw) return null;
  try {
    let s = JSON.parse(raw);
    if (s.exp < Date.now()) {
      await env.SESSIONS.delete("s:" + id);
      return null;
    }
    if (!s.access_exp || s.access_exp < Date.now() + 60000) {
      s = await refreshToken(env, s);
      await env.SESSIONS.put("s:" + id, JSON.stringify(s), {
        expirationTtl: Math.max(60, Math.floor((s.exp - Date.now()) / 1000))
      });
    }
    return { ...s, id };
  } catch {
    return null;
  }
}
async function handle(request, env) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin") || "";
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin, env) });
  const headers = cors(origin, env);
  try {
    if (url.pathname === "/auth/login" && request.method === "GET") {
      const state = randomId(24);
      await env.SESSIONS.put("state:" + state, "1", { expirationTtl: 600 });
      const callback = url.origin + "/auth/callback";
      const q = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: callback, state });
      return Response.redirect("https://github.com/login/oauth/authorize?" + q.toString(), 302);
    }
    if (url.pathname === "/auth/callback" && request.method === "GET") {
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      if (!code || !state || !(await env.SESSIONS.get("state:" + state))) {
        return new Response("Phiên đăng nhập không hợp lệ. Hãy quay lại trang quản trị.", { status: 400 });
      }
      await env.SESSIONS.delete("state:" + state);
      const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code })
      });
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) throw new Error("GitHub không cấp quyền truy cập.");
      const me = await gh("/user", tokenData.access_token);
      if ((me.login || "").toLowerCase() !== OWNER.toLowerCase()) {
        throw new Error("Tài khoản GitHub này không có quyền quản trị 247 App Store.");
      }
      const id = randomId(32);
      const session = {
        token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        access_exp: Date.now() + ((tokenData.expires_in || 28800) * 1000),
        refresh_exp: Date.now() + ((tokenData.refresh_token_expires_in || 15811200) * 1000),
        login: me.login,
        avatar: me.avatar_url,
        exp: Date.now() + SESSION_TTL
      };
      await env.SESSIONS.put("s:" + id, JSON.stringify(session), { expirationTtl: SESSION_TTL });
      return Response.redirect((env.SITE_ORIGIN || "https://vodanhhp.github.io") + "/247-App-Store/#session=" + id, 302);
    }
    if (url.pathname === "/auth/me" && request.method === "GET") {
      const s = await getSession(request, env);
      if (!s) return json({ authenticated: false }, 401, headers);
      return json({ authenticated: true, login: s.login, avatar: s.avatar }, 200, headers);
    }
    if (url.pathname === "/auth/logout" && request.method === "POST") {
      const s = await getSession(request, env);
      if (s) await env.SESSIONS.delete("s:" + s.id);
      return json({ ok: true }, 200, headers);
    }

    const s = await getSession(request, env);
    if (!s) return json({ error: "Phiên đăng nhập đã hết hạn. Hãy đăng nhập GitHub lại." }, 401, headers);

    if (url.pathname === "/api/releases" && request.method === "GET") {
      const releases = await gh("/repos/" + OWNER + "/" + REPO + "/releases?per_page=100", s.token);
      return json({ releases }, 200, headers);
    }
    if (url.pathname === "/api/catalog" && request.method === "GET") {
      const d = await gh("/repos/" + OWNER + "/" + REPO + "/contents/data/apps.json?ref=" + BRANCH, s.token);
      return json({ apps: JSON.parse(decodeB64(d.content)), sha: d.sha }, 200, headers);
    }
    if (url.pathname === "/api/catalog" && request.method === "PUT") {
      const body = await request.json();
      if (!Array.isArray(body.apps) || typeof body.sha !== "string") {
        return json({ error: "Dữ liệu danh sách không hợp lệ." }, 400, headers);
      }
      const d = await gh("/repos/" + OWNER + "/" + REPO + "/contents/data/apps.json", s.token, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Update 247 App Store catalog",
          content: b64utf(JSON.stringify(body.apps, null, 2) + "\n"),
          sha: body.sha,
          branch: BRANCH
        })
      });
      return json({ sha: d.content.sha }, 200, headers);
    }
    if (url.pathname === "/api/upload" && request.method === "POST") {
      const size = Number(request.headers.get("Content-Length") || 0);
      if (size > MAX_UPLOAD_BYTES) {
        return json({ error: "Tệp vượt giới hạn 95 MB hiện tại. Cần nâng cấp sang R2 multipart để hỗ trợ tệp lớn." }, 413, headers);
      }
      const name = url.searchParams.get("name") || "file";
      const tag = url.searchParams.get("tag");
      const title = url.searchParams.get("title") || tag;
      if (!tag) return json({ error: "Thiếu mã phiên bản." }, 400, headers);
      let release;
      try {
        release = await gh("/repos/" + OWNER + "/" + REPO + "/releases/tags/" + encodeURIComponent(tag), s.token);
      } catch {
        release = await gh("/repos/" + OWNER + "/" + REPO + "/releases", s.token, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tag_name: tag, name: title, body: "Phát hành từ 247 App Store",
            draft: false, prerelease: false, target_commitish: BRANCH
          })
        });
      }
      const previous = (release.assets || []).find(a => a.name === name);
      if (previous) await gh("/repos/" + OWNER + "/" + REPO + "/releases/assets/" + previous.id, s.token, { method: "DELETE" });
      const uploadUrl = release.upload_url.split("{")[0] + "?name=" + encodeURIComponent(name);
      const upload = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + s.token,
          "Content-Type": request.headers.get("Content-Type") || "application/octet-stream",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "247-App-Store"
        },
        body: request.body
      });
      const asset = await upload.json().catch(() => ({}));
      if (!upload.ok) throw new Error(asset.message || "Không tải được tệp lên GitHub Releases.");
      return json({ url: asset.browser_download_url, tag }, 200, headers);
    }
    return json({ error: "Không tìm thấy API." }, 404, headers);
  } catch (e) {
    return json({ error: e.message || "Lỗi máy chủ." }, 500, headers);
  }
}
export default { fetch: handle };
