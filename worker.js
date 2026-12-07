// TalkSeven API — Cloudflare Worker (D1 + R2 + Durable Objects)

const CORS = {
  "Access-Control-Allow-Origin": "*", // Bearer token istifadə olunur (cookie yox) → CSRF riski yoxdur
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization,Content-Type,Upgrade,Sec-WebSocket-Protocol",
  "Access-Control-Max-Age": "86400",
};
const DAY = 86400000;
const SESSION_MS = 14 * DAY;
// Cloudflare Workers PBKDF2-ni 100 000 iterasiyadan çox qəbul etmir (NotSupportedError).
// Pulsuz planda CPU limiti (10ms) aşılarsa (xəta 1102), bu ədədi azalt, məs. 60000.
const PBKDF2_ITERATIONS = 100000;
const enc = new TextEncoder();
const dec = new TextDecoder();

const response = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
const fail = (message, status = 400) => response({ ok: false, error: message }, status);
const uid = () => crypto.randomUUID();
const body = async (req) => { try { return await req.json(); } catch { return {}; } };

function b64(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function unb64(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  s += "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Token: Authorization başlığı və ya brauzer WebSocket alt-protokolu ("bearer.<token>")
function getToken(req) {
  const header = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (header) return header;
  const bearer = (req.headers.get("Sec-WebSocket-Protocol") || "").split(",").map((x) => x.trim()).find((x) => x.startsWith("bearer."));
  return bearer ? bearer.slice(7) : "";
}

// Format: pbkdf2$<iterasiya>$<salt>$<hash>  (köhnə "salt.hash" formatı da oxunur)
async function derive(password, salt, iterations) {
  const material = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: unb64(salt), iterations, hash: "SHA-256" }, material, 256);
  return b64(bits);
}
async function passwordHash(password) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${await derive(password, salt, PBKDF2_ITERATIONS)}`;
}
async function verifyPassword(password, stored) {
  const parts = String(stored).split("$");
  let iterations, salt, expected;
  if (parts[0] === "pbkdf2" && parts.length === 4) [, iterations, salt, expected] = [0, Number(parts[1]), parts[2], parts[3]];
  else { const p = String(stored).split("."); if (p.length !== 2) return false; [salt, expected, iterations] = [p[0], p[1], PBKDF2_ITERATIONS]; }
  if (!salt || !expected || !iterations || iterations > 100000) return false;
  return safeEqual(await derive(password, salt, iterations), expected);
}

async function signToken(user, secret, sessionId) {
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const now = Math.floor(Date.now() / 1000);
  const payload = b64(enc.encode(JSON.stringify({ sub: user.id, email: user.email, sid: sessionId, iat: now, exp: now + SESSION_MS / 1000 })));
  const data = `${head}.${payload}`;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${data}.${b64(await crypto.subtle.sign("HMAC", key, enc.encode(data)))}`;
}

async function authenticate(req, env) {
  const token = getToken(req);
  if (!token || !env.JWT_SECRET) return null;
  const [h, p, s] = token.split(".");
  if (!h || !p || !s) return null;
  try {
    const key = await crypto.subtle.importKey("raw", enc.encode(env.JWT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("HMAC", key, unb64(s), enc.encode(`${h}.${p}`)))) return null;
    const claims = JSON.parse(dec.decode(unb64(p)));
    if (!claims.sub || !claims.sid || claims.exp < Date.now() / 1000) return null;
    const session = await env.DB.prepare("SELECT id FROM sessions WHERE id=? AND user_id=? AND expires_at>?").bind(claims.sid, claims.sub, Date.now()).first();
    if (!session) return null;
    return await env.DB.prepare("SELECT id,email,username,avatar_url,bio,custom_id,is_online,last_seen,created_at FROM users WHERE id=?").bind(claims.sub).first();
  } catch { return null; }
}

// Sürət limiti (wrangler.jsonc-dəki "ratelimits"). Binding yoxdursa və ya xəta olarsa, sorğu keçir.
async function limited(env, name, key) {
  const l = env[name];
  if (!l) return false;
  try { return !(await l.limit({ key })).success; } catch { return false; }
}

const isMember = async (env, chatId, userId) =>
  !!(await env.DB.prepare("SELECT 1 FROM chat_members WHERE chat_id=? AND user_id=?").bind(chatId, userId).first());

async function cleanup(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS message_replies (
    message_id TEXT PRIMARY KEY,
    reply_to_id TEXT NOT NULL,
    reply_to_body TEXT NOT NULL,
    reply_to_sender_id TEXT NOT NULL,
    reply_to_sender_name TEXT NOT NULL
  )`).run();
  const now = Date.now();
  const expired = await env.DB.prepare(
    "SELECT media_key FROM messages WHERE expires_at<=? AND media_key IS NOT NULL UNION SELECT media_key FROM statuses WHERE expires_at<=? AND media_key IS NOT NULL"
  ).bind(now, now).all();
  for (const row of expired.results || []) if (row.media_key) await env.MEDIA.delete(row.media_key).catch(() => {});
  await env.DB.batch([
    env.DB.prepare("DELETE FROM message_replies WHERE message_id IN (SELECT id FROM messages WHERE expires_at<=?)").bind(now),
    env.DB.prepare("DELETE FROM messages WHERE expires_at<=?").bind(now),
    env.DB.prepare("DELETE FROM statuses WHERE expires_at<=?").bind(now),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at<=?").bind(now),
    env.DB.prepare("UPDATE users SET is_online=0 WHERE last_seen<?").bind(now - 3 * 60000),
  ]);
}

const IMG = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MEDIA = {
  "chat-image": { ttl: 5 * DAY, max: 10 << 20, types: IMG },
  "chat-video": { ttl: 5 * DAY, max: 30 << 20, types: ["video/mp4", "video/webm"] },
  "chat-audio": { ttl: 5 * DAY, max: 15 << 20, types: ["audio/webm", "audio/mp4", "audio/ogg", "audio/mpeg", "audio/aac"] },
  "status-image": { ttl: DAY, max: 10 << 20, types: IMG },
  "status-video": { ttl: 12 * 3600000, max: 50 << 20, types: ["video/mp4", "video/webm"] },
};

async function upload(req, env, user, url) {
  const kind = url.searchParams.get("kind") || "";
  const policy = MEDIA[kind];
  if (!policy) return fail("Unsupported media kind");
  const type = (req.headers.get("Content-Type") || "").split(";")[0].toLowerCase();
  if (!policy.types.includes(type)) return fail("Unsupported media type", 415);
  const data = await req.arrayBuffer();
  if (!data.byteLength || data.byteLength > policy.max) return fail("File size is invalid", 413);
  const key = `${user.id}/${kind}/${uid()}`;
  const expires = Date.now() + policy.ttl;
  await env.MEDIA.put(key, data, {
    httpMetadata: { contentType: type, cacheControl: "private, max-age=300" },
    customMetadata: { owner: user.id, kind, expiresAt: String(expires) },
  });
  return response({ ok: true, key, url: `${url.origin}/media/${key}`, expiresAt: expires, size: data.byteLength });
}

const mediaUrl = (url, key) => (key ? `${url.origin}/media/${key}` : null); // URL həmişə serverdə qurulur

async function requireOwnedMedia(env, key, userId) {
  const object = await env.MEDIA.head(String(key));
  return !!object && object.customMetadata?.owner === userId;
}

async function route(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  const ip = req.headers.get("CF-Connecting-IP") || "unknown";

  if (method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (path === "/health") return response({ ok: true, service: "TalkSeven API", database: !!env.DB, storage: !!env.MEDIA, chatRoom: !!env.CHAT_ROOM, now: Date.now() });

  // ---- REGISTER ----
  if (path === "/auth/register" && method === "POST") {
    if (await limited(env, "AUTH_LIMITER", "register:" + ip)) return fail("Çox sayda cəhd. Bir dəqiqə sonra yenidən yoxla.", 429);
    const b = await body(req);
    const email = String(b.email || "").trim().toLowerCase();
    const username = String(b.username || "").trim();
    const password = String(b.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Email düzgün deyil");
    if (username.length < 3 || username.length > 24) return fail("İstifadəçi adı 3-24 simvol olmalıdır");
    if (password.length < 10 || password.length > 128) return fail("Şifrə ən azı 10 simvol olmalıdır");
    if (!env.JWT_SECRET) return fail("Server konfiqurasiyası tamamlanmayıb", 500);
    const id = uid(), now = Date.now();
    const hash = await passwordHash(password);
    const customId = String(Math.floor(100000 + Math.random() * 900000));
    try {
      await env.DB.prepare(
        "INSERT INTO users(id,email,username,username_norm,password_hash,custom_id,last_seen,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)"
      ).bind(id, email, username, username.toLowerCase(), hash, customId, now, now, now).run();
    } catch { return fail("Bu email və ya istifadəçi adı artıq istifadə olunur", 409); }
    const sid = uid();
    await env.DB.prepare("INSERT INTO sessions(id,user_id,expires_at,created_at) VALUES(?,?,?,?)").bind(sid, id, now + SESSION_MS, now).run();
    const user = { id, email, username };
    return response({ ok: true, token: await signToken(user, env.JWT_SECRET, sid), user: { ...user, custom_id: customId } });
  }

  // ---- LOGIN ----
  if (path === "/auth/login" && method === "POST") {
    if (await limited(env, "AUTH_LIMITER", "login:" + ip)) return fail("Çox sayda cəhd. Bir dəqiqə sonra yenidən yoxla.", 429);
    const b = await body(req);
    const email = String(b.email || "").trim().toLowerCase();
    const password = String(b.password || "");
    if (!env.JWT_SECRET) return fail("Server konfiqurasiyası tamamlanmayıb", 500);
    const user = await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
    // istifadəçi olmasa da hash hesablanır: cavab vaxtına görə e-poçtun mövcudluğu bilinməsin
    const ok = await verifyPassword(password, user?.password_hash || "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAA");
    if (!user || !ok) return fail("Email və ya şifrə yanlışdır", 401);
    const now = Date.now(), sid = uid();
    await env.DB.prepare("INSERT INTO sessions(id,user_id,expires_at,created_at) VALUES(?,?,?,?)").bind(sid, user.id, now + SESSION_MS, now).run();
    await env.DB.prepare("UPDATE users SET is_online=1,last_seen=?,updated_at=? WHERE id=?").bind(now, now, user.id).run();
    return response({
      ok: true,
      token: await signToken(user, env.JWT_SECRET, sid),
      user: { id: user.id, email: user.email, username: user.username, avatar_url: user.avatar_url, custom_id: user.custom_id },
    });
  }

  // ---- bundan sonrası giriş tələb edir ----
  const user = await authenticate(req, env);
  if (!user) return fail("Giriş tələb olunur", 401);

  if (path === "/auth/me" && method === "GET") return response({ ok: true, user });

  if (path === "/auth/logout" && method === "POST") {
    await env.DB.prepare("UPDATE users SET is_online=0,last_seen=?,updated_at=? WHERE id=?").bind(Date.now(), Date.now(), user.id).run();
    try {
      const claims = JSON.parse(dec.decode(unb64(getToken(req).split(".")[1])));
      await env.DB.prepare("DELETE FROM sessions WHERE id=?").bind(claims.sid).run();
    } catch {}
    return response({ ok: true });
  }

  // ---- İSTİFADƏÇİ AXTARIŞI ----
  if (path === "/users/search" && method === "GET") {
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    if (q.length < 2) return response({ ok: true, users: [] });
    const like = q.replace(/[\\%_]/g, (c) => "\\" + c) + "%"; // % və _ joker kimi işləməsin
    const r = await env.DB.prepare(
      "SELECT id,username,custom_id,avatar_url,CASE WHEN is_online=1 AND last_seen>? THEN 1 ELSE 0 END AS is_online,last_seen FROM users WHERE (username_norm LIKE ? ESCAPE '\\' OR custom_id=?) AND id!=? LIMIT 20"
    ).bind(Date.now() - 30000, like, q, user.id).all();
    return response({ ok: true, users: r.results });
  }

  // ---- SÖHBƏT SİYAHISI (qarşı tərəf + son mesajla) ----
  if (path === "/chats" && method === "GET") {
    const now = Date.now();
    const r = await env.DB.prepare(`
      SELECT c.id, c.type, c.title, c.updated_at,
        pu.id AS peer_id, pu.username AS peer_username, pu.avatar_url AS peer_avatar, CASE WHEN pu.is_online=1 AND pu.last_seen>? THEN 1 ELSE 0 END AS peer_online,
        (SELECT body FROM messages WHERE chat_id=c.id AND expires_at>? ORDER BY created_at DESC LIMIT 1) AS last_body,
        (SELECT type FROM messages WHERE chat_id=c.id AND expires_at>? ORDER BY created_at DESC LIMIT 1) AS last_type
      FROM chats c
      JOIN chat_members m ON m.chat_id=c.id AND m.user_id=?
      LEFT JOIN chat_members pm ON pm.chat_id=c.id AND pm.user_id!=? AND c.type='direct'
      LEFT JOIN users pu ON pu.id=pm.user_id
      ORDER BY c.updated_at DESC LIMIT 100
    `).bind(now - 30000, now, now, user.id, user.id).all();
    const chats = r.results.map((c) => ({
      id: c.id, type: c.type, title: c.title, updated_at: c.updated_at,
      peer: c.peer_id ? { id: c.peer_id, username: c.peer_username, avatar_url: c.peer_avatar, is_online: c.peer_online } : null,
      lastMessage: c.last_type ? { text: c.last_type === "text" ? c.last_body : "📎 Media" } : null,
    }));
    return response({ ok: true, chats });
  }

  // ---- DIRECT SÖHBƏT ----
  if (path === "/chats/direct" && method === "POST") {
    const b = await body(req);
    const peer = String(b.userId || "");
    if (!peer || peer === user.id) return fail("İstifadəçi seçilməyib");
    if (!(await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(peer).first())) return fail("İstifadəçi tapılmadı", 404);
    const existing = await env.DB.prepare(
      "SELECT c.id FROM chats c JOIN chat_members a ON a.chat_id=c.id AND a.user_id=? JOIN chat_members b ON b.chat_id=c.id AND b.user_id=? WHERE c.type='direct' LIMIT 1"
    ).bind(user.id, peer).first();
    if (existing) return response({ ok: true, chatId: existing.id });
    const id = uid(), now = Date.now();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO chats(id,type,created_by,created_at,updated_at) VALUES(?,'direct',?,?,?)").bind(id, user.id, now, now),
      env.DB.prepare("INSERT INTO chat_members(chat_id,user_id,joined_at) VALUES(?,?,?)").bind(id, user.id, now),
      env.DB.prepare("INSERT INTO chat_members(chat_id,user_id,joined_at) VALUES(?,?,?)").bind(id, peer, now),
    ]);
    return response({ ok: true, chatId: id }, 201);
  }

  // ---- REAL-VAXT (WebSocket) ----
  const connect = path.match(/^\/chats\/([^/]+)\/connect$/);
  if (connect && method === "GET") {
    if (req.headers.get("Upgrade")?.toLowerCase() !== "websocket") return fail("WebSocket bağlantısı tələb olunur", 426);
    if (!(await isMember(env, connect[1], user.id))) return fail("Bu söhbətə giriş icazəsi yoxdur", 403);
    if (!env.CHAT_ROOM) return fail("CHAT_ROOM binding qoşulmayıb", 500);
    const room = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(connect[1]));
    return room.fetch(new Request("https://room/connect", { method: "GET", headers: req.headers }));
  }

  // ---- MESAJLAR ----
  const msgs = path.match(/^\/chats\/([^/]+)\/messages$/);
  if (msgs && (method === "GET" || method === "POST")) {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS message_replies (
      message_id TEXT PRIMARY KEY,
      reply_to_id TEXT NOT NULL,
      reply_to_body TEXT NOT NULL,
      reply_to_sender_id TEXT NOT NULL,
      reply_to_sender_name TEXT NOT NULL
    )`).run();
  }
  if (msgs && method === "GET") {
    if (!(await isMember(env, msgs[1], user.id))) return fail("Bu söhbətə giriş icazəsi yoxdur", 403);
    const r = await env.DB.prepare(
      `SELECT m.id,m.chat_id,m.sender_id,m.type,m.body,m.media_url,m.created_at,m.expires_at,
        r.reply_to_id,r.reply_to_body,r.reply_to_sender_id,r.reply_to_sender_name
       FROM messages m LEFT JOIN message_replies r ON r.message_id=m.id
       WHERE m.chat_id=? AND m.expires_at>? ORDER BY m.created_at DESC LIMIT 100`
    ).bind(msgs[1], Date.now()).all();
    return response({ ok: true, messages: r.results.reverse() });
  }

  if (msgs && method === "POST") {
    const chatId = msgs[1];
    if (!(await isMember(env, chatId, user.id))) return fail("Bu söhbətə giriş icazəsi yoxdur", 403);
    if (await limited(env, "MSG_LIMITER", user.id)) return fail("Çox tez yazırsan. Bir az gözlə.", 429);
    const b = await body(req);
    const type = String(b.type || "text");
    const text = String(b.body ?? b.text ?? "").slice(0, 5000);
    if (!["text", "image", "video", "audio", "file"].includes(type)) return fail("Mesaj növü düzgün deyil");
    if (type === "text" && !text.trim()) return fail("Boş mesaj göndərilə bilməz");
    if (type !== "text" && !b.mediaKey) return fail("Media əvvəlcə yüklənməlidir");
    if (b.mediaKey && !(await requireOwnedMedia(env, b.mediaKey, user.id))) return fail("Media faylı tapılmadı", 404);
    let reply = null;
    if (b.replyToId) {
      reply = await env.DB.prepare(`SELECT m.id,m.sender_id,m.type,m.body,u.username AS sender_name
        FROM messages m JOIN users u ON u.id=m.sender_id
        WHERE m.id=? AND m.chat_id=? AND m.expires_at>?`).bind(String(b.replyToId), chatId, Date.now()).first();
      if (!reply) return fail("Cavab verilən mesaj tapılmadı", 404);
    }
    const now = Date.now(), id = uid();
    const expires = now + (type === "text" ? 28 * DAY : 5 * DAY);
    const key = b.mediaKey ? String(b.mediaKey) : null;
    const murl = mediaUrl(url, key);
    const statements = [
      env.DB.prepare("INSERT INTO messages(id,chat_id,sender_id,type,body,media_key,media_url,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?)")
        .bind(id, chatId, user.id, type, text, key, murl, now, expires),
      env.DB.prepare("UPDATE chats SET updated_at=? WHERE id=?").bind(now, chatId),
    ];
    if (reply) statements.push(env.DB.prepare(`INSERT INTO message_replies(message_id,reply_to_id,reply_to_body,reply_to_sender_id,reply_to_sender_name) VALUES(?,?,?,?,?)`)
      .bind(id, reply.id, reply.type === "text" ? reply.body : `${reply.type} mesajı`, reply.sender_id, reply.sender_name));
    await env.DB.batch(statements);
    const message = { id, chat_id: chatId, sender_id: user.id, type, body: text, media_url: murl, created_at: now, expires_at: expires,
      ...(reply ? { reply_to_id: reply.id, reply_to_body: reply.type === "text" ? reply.body : `${reply.type} mesajı`, reply_to_sender_id: reply.sender_id, reply_to_sender_name: reply.sender_name } : {}) };
    if (env.CHAT_ROOM) {
      await env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(chatId))
        .fetch("https://room/broadcast", { method: "POST", body: JSON.stringify({ type: "message", message }) })
        .catch((e) => console.error("Broadcast error:", e));
    }
    return response({ ok: true, message }, 201);
  }

  // ---- STATUSLAR ----
  if (path === "/statuses" && method === "GET") {
    const r = await env.DB.prepare(
      "SELECT s.id,s.user_id,u.username,s.caption,s.media_type,s.media_url,s.created_at,s.expires_at FROM statuses s JOIN users u ON u.id=s.user_id WHERE s.expires_at>? ORDER BY s.created_at DESC LIMIT 200"
    ).bind(Date.now()).all();
    return response({ ok: true, statuses: r.results });
  }

  if (path === "/statuses" && method === "POST") {
    const b = await body(req);
    const type = String(b.mediaType || "text");
    const caption = String(b.caption || "").slice(0, 500);
    if (!["text", "image", "video"].includes(type)) return fail("Status növü düzgün deyil");
    if (type !== "text" && !b.mediaKey) return fail("Media əvvəlcə yüklənməlidir");
    if (b.mediaKey && !(await requireOwnedMedia(env, b.mediaKey, user.id))) return fail("Media faylı tapılmadı", 404);
    const now = Date.now(), id = uid();
    const expires = now + (type === "image" ? DAY : 12 * 3600000);
    const key = b.mediaKey ? String(b.mediaKey) : null;
    await env.DB.prepare("INSERT INTO statuses(id,user_id,caption,media_type,media_key,media_url,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?)")
      .bind(id, user.id, caption, type, key, mediaUrl(url, key), now, expires).run();
    return response({ ok: true, id, expiresAt: expires }, 201);
  }

  // ---- MEDIA ----
  if (path === "/upload" && method === "POST") return upload(req, env, user, url);

  const media = path.match(/^\/media\/(.+)$/);
  if (media && (method === "GET" || method === "HEAD")) {
    const object = await env.MEDIA.get(decodeURIComponent(media[1]));
    if (!object) return fail("Fayl tapılmadı", 404);
    const h = new Headers(CORS);
    object.writeHttpMetadata(h);
    h.set("X-Content-Type-Options", "nosniff");
    return new Response(method === "HEAD" ? null : object.body, { headers: h });
  }

  // ---- PRESENCE ----
  if (path === "/presence/offline" && method === "POST") {
    const now = Date.now();
    await env.DB.prepare("UPDATE users SET is_online=0,last_seen=?,updated_at=? WHERE id=?").bind(now, now, user.id).run();
    return response({ ok: true, status: "offline", lastSeen: now });
  }
  if (path === "/presence" && method === "POST") {
    const now = Date.now();
    await env.DB.prepare("UPDATE users SET is_online=1,last_seen=?,updated_at=? WHERE id=?").bind(now, now, user.id).run();
    return response({ ok: true, status: "online", lastSeen: now });
  }

  return fail("Endpoint tapılmadı", 404);
}

export default {
  async fetch(req, env) {
    try { return await route(req, env); }
    catch (err) { console.error("TalkSeven API error:", err); return fail("Server xətası", 500); }
  },
  async scheduled(_event, env, ctx) { ctx.waitUntil(cleanup(env)); },
};

// ---- Durable Object: söhbət otağı ----
export class ChatRoom {
  constructor(state, env) { this.state = state; this.env = env; }

  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/broadcast" && req.method === "POST") {
      const data = await req.text();
      for (const ws of this.state.getWebSockets()) {
        try { ws.send(data); } catch (e) { console.error("WebSocket send error:", e); }
      }
      return new Response("ok");
    }

    if (url.pathname === "/connect" && req.method === "GET" && req.headers.get("Upgrade")?.toLowerCase() === "websocket") {
      const protocols = (req.headers.get("Sec-WebSocket-Protocol") || "").split(",").map((x) => x.trim());
      if (!protocols.includes("talkseven")) return new Response("Missing WebSocket protocol", { status: 400 });
      const pair = new WebSocketPair();
      this.state.acceptWebSocket(pair[1]);
      return new Response(null, { status: 101, webSocket: pair[0], headers: { "Sec-WebSocket-Protocol": "talkseven" } });
    }
    return new Response("Not found", { status: 404 });
  }

  async webSocketMessage(ws, message) {
    if (message === "ping") ws.send(JSON.stringify({ type: "pong" })); // bağlantını canlı saxlamaq üçün
  }
  async webSocketClose() {}
  async webSocketError(_ws, error) { console.error("WebSocket error:", error); }
}