// Hausbar: verschickt Web-Push-Mitteilungen, auch wenn die App geschlossen ist.
// Läuft als Cloudflare Worker (kostenloser Tarif). Einrichtung: siehe README.md in diesem Ordner.
//
// Braucht in den Worker-Einstellungen:
//   KV-Bindung  PUSH      Speicher für Geräte und den automatisch erzeugten Schlüssel
//   Variable    BAR_MAIL  E-Mail des Bar-Kontos
//
// Der Worker glaubt dem Absender nichts: Drink, Name und Status liest er selbst aus Firestore.
const PROJECT = 'hausbar-df2b4';
const DAY = 86400;
const CORS = {'Access-Control-Allow-Origin': '*'};
// Nur echte Push-Dienste, damit der Worker keine beliebigen Adressen aufruft
const PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
};
const json = (data, status = 200) => Response.json(data, {status, headers: CORS});

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, {headers: CORS});
    const {pathname, origin} = new URL(req.url);
    try {
      if (req.method === 'GET' && pathname === '/key') return json({key: (await vapid(env, true)).pub});
      if (req.method !== 'POST') return json({error: 'Nicht gefunden'}, 404);
      const text = await req.text();
      if (text.length > 8000) return json({error: 'Zu groß'}, 413);
      const body = JSON.parse(text);
      if (pathname === '/bar') return await addBar(env, body);
      if (pathname === '/order') return await newOrder(env, origin, body);
      if (pathname === '/done') return await orderDone(env, origin, body);
      return json({error: 'Nicht gefunden'}, 404);
    } catch (e) {
      console.error(e);
      return json({error: e.message}, 500);
    }
  }
};

// Bar-Gerät anmelden, nur mit gültigem Login des Bar-Kontos
async function addBar(env, {sub, token}) {
  sub = cleanSub(sub);
  if (!sub) return json({error: 'Ungültiges Gerät'}, 400);
  if (!await isBar(token, env.BAR_MAIL)) return json({error: 'Dieses Konto ist nicht das Bar-Konto (BAR_MAIL prüfen)'}, 403);
  const id = b64(await crypto.subtle.digest('SHA-256', enc.encode(sub.endpoint)));
  await env.PUSH.put('bar:' + id, JSON.stringify(sub), {expirationTtl: 90 * DAY});
  return json({ok: true});
}

// Neue Bestellung: einmal an alle Bar-Geräte. Das Gerät des Gastes merken für „fertig“.
async function newOrder(env, origin, {id, sub}) {
  const o = await order(id);
  if (!o || o.done) return json({error: 'Keine offene Bestellung'}, 404);
  sub = cleanSub(sub);
  const key = 'order:' + id, old = await env.PUSH.get(key, 'json');
  if (!old || (sub && !old.sub)) await env.PUSH.put(key, JSON.stringify({sub}), {expirationTtl: DAY});
  // Schon gemeldet oder zu alt (z. B. später nachgemeldetes Gäste-Gerät)
  if (old || Date.now() - o.created > 600000) return json({sent: 0});
  const {keys} = await env.PUSH.list({prefix: 'bar:', limit: 20});
  const msg = {title: '🍸 Neue Bestellung', body: o.drink + ' für ' + o.name, tag: 'neu-' + id, url: './bar.html'};
  const sent = await Promise.all(keys.map(async k => {
    const s = await env.PUSH.get(k.name, 'json');
    return s && send(env, origin, s, msg, k.name);
  }));
  return json({sent: sent.filter(Boolean).length});
}

// Bestellung fertig: an das Gerät des Gastes
async function orderDone(env, origin, {id}) {
  const o = await order(id);
  if (!o?.done) return json({error: 'Bestellung ist nicht fertig'}, 404);
  const key = 'order:' + id, sub = (await env.PUSH.get(key, 'json'))?.sub;
  if (!sub) return json({sent: 0});
  await env.PUSH.delete(key);
  const ok = await send(env, origin, sub, {title: '✅ Fertig', body: 'Dein ' + o.drink + ' ist fertig, bitte abholen.', tag: 'fertig-' + id, url: './'});
  return json({sent: ok ? 1 : 0});
}

function cleanSub(s) {
  try {
    const u = new URL(s.endpoint);
    if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname) || s.endpoint.length > 1000) return null;
    if (unb64(s.keys.p256dh).length !== 65 || unb64(s.keys.auth).length !== 16) return null;
    return {endpoint: s.endpoint, keys: {p256dh: s.keys.p256dh, auth: s.keys.auth}};
  } catch { return null; }
}

async function order(id) {
  if (!/^[\w-]{1,100}$/.test(id || '')) return null;
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/orders/${id}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Firestore: ' + r.status);
  const {fields: f, createTime} = await r.json();
  return {drink: f.drink.stringValue, name: f.name.stringValue, done: f.done.booleanValue, created: Date.parse(createTime)};
}

// Firebase-Login prüfen: Signatur von Google, richtiges Projekt, nicht abgelaufen, richtige E-Mail
async function isBar(token, mail) {
  if (!mail || typeof token !== 'string') return false;
  try {
    const [h, p, s] = token.split('.'), part = x => JSON.parse(new TextDecoder().decode(unb64(x)));
    const head = part(h), c = part(p);
    if (head.alg !== 'RS256') return false;
    const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    const jwk = (await r.json()).keys.find(k => k.kid === head.kid);
    if (!jwk) return false;
    const alg = {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'};
    const key = await crypto.subtle.importKey('jwk', jwk, alg, false, ['verify']);
    return await crypto.subtle.verify(alg, key, unb64(s), enc.encode(h + '.' + p))
      && c.aud === PROJECT && c.iss === 'https://securetoken.google.com/' + PROJECT
      && c.exp * 1000 > Date.now() && c.email?.toLowerCase() === mail.trim().toLowerCase();
  } catch { return false; }
}

// Schlüsselpaar des Absenders. Entsteht beim ersten Aufruf von /key und bleibt danach gleich.
async function vapid(env, create) {
  let v = await env.PUSH.get('vapid', 'json');
  if (!v) {
    if (!create) throw new Error('Kein Schlüssel, bitte einmal /key öffnen');
    const k = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']);
    v = {pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey)};
    await env.PUSH.put('vapid', JSON.stringify(v));
  }
  return v;
}

async function send(env, origin, sub, msg, kvKey) {
  try {
    const v = await vapid(env);
    const part = x => b64(enc.encode(JSON.stringify(x)));
    const unsigned = part({typ: 'JWT', alg: 'ES256'}) + '.' + part({
      aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + DAY / 2, sub: origin});
    const key = await crypto.subtle.importKey('jwk', v.jwk, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']);
    const sig = await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, key, enc.encode(unsigned));
    const r = await fetch(sub.endpoint, {method: 'POST', body: await encrypt(sub.keys, JSON.stringify(msg)), headers: {
      Authorization: `vapid t=${unsigned}.${b64(sig)}, k=${v.pub}`,
      'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high'}});
    if (r.ok) return true;
    console.error('Push', r.status, await r.text());
    if (kvKey && (r.status === 404 || r.status === 410)) await env.PUSH.delete(kvKey); // Gerät abgemeldet
  } catch (e) { console.error(e); }
  return false;
}

// Verschlüsselung nach RFC 8291 / RFC 8188 (aes128gcm)
async function encrypt(keys, text) {
  const ecdh = {name: 'ECDH', namedCurve: 'P-256'};
  const client = unb64(keys.p256dh), auth = unb64(keys.auth), salt = crypto.getRandomValues(new Uint8Array(16));
  const own = await crypto.subtle.generateKey(ecdh, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', own.publicKey));
  const secret = await crypto.subtle.deriveBits(
    {name: 'ECDH', public: await crypto.subtle.importKey('raw', client, ecdh, false, [])}, own.privateKey, 256);
  const hkdf = async (ikm, salt, info, len) => new Uint8Array(await crypto.subtle.deriveBits(
    {name: 'HKDF', hash: 'SHA-256', salt, info}, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
  const ikm = await hkdf(secret, auth, concat(enc.encode('WebPush: info\0'), client, pub), 32);
  const cek = await hkdf(ikm, salt, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(ikm, salt, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const data = await crypto.subtle.encrypt({name: 'AES-GCM', iv: nonce}, aes, concat(enc.encode(text), new Uint8Array([2])));
  return concat(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, new Uint8Array(data));
}
