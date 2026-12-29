/* PIO Overwatch phone alerts (Cloudflare Worker).
   The app stays on Firebase; this only remembers which phones want alerts and sends them.

   POST /subscribe    { sub }                     this phone wants alerts for the signed-in person
   POST /unsubscribe  { endpoint }                stop sending to this phone
   POST /notify       { items: [{ to, id, title, body, url }] }   send alerts to people (each id once per person)

   Every call carries the person's Firebase sign-in token. The worker checks it by reading that person's
   members/{uid} record from Firestore with the same token, so only active staff can use it.
   Storage (KV "SUBS"): u:<username> -> phones, s:<username> -> ids already sent. */
import { send } from './webpush.js';
import { fbScan, fbPosts } from './fb.js';

const json = function(body, status, cors){ return new Response(JSON.stringify(body), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) }); };

function safeUrl(u){
  const s = String(u || './').trim().slice(0, 120);
  return /^\.\/(\?[a-z0-9=&_-]+)?(#[a-z0-9_-]+)?$/i.test(s) ? s : './';
}
function safeEndpoint(ep){
  try {
    const u = new URL(String(ep || ''));
    if (u.protocol !== 'https:') return false;
    return /(^|\.)((fcm|android)\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com|push\.samsungosp\.com)$/i.test(u.hostname);
  } catch (e) { return false; }
}

function corsFor(req, env){
  const origin = req.headers.get('Origin') || '', ok = String(env.ORIGINS || '').split(',').map(function(s){ return s.trim(); }).indexOf(origin) >= 0;
  return ok ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' } : null;
}

/* who is calling: the sign-in token must belong to an active member */
async function who(req, env){
  const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const part = tok.split('.')[1]; if (!part) return null;
  let claims; try { const b = part.replace(/-/g, '+').replace(/_/g, '/'); claims = JSON.parse(atob(b + '==='.slice((b.length + 3) % 4))); } catch (e) { return null; }
  if (!claims.user_id || claims.aud !== env.FIREBASE_PROJECT || claims.exp * 1000 < Date.now()) return null;
  // Firestore checks the token itself; the rules only let people read their own member record
  const url = 'https://firestore.googleapis.com/v1/projects/' + env.FIREBASE_PROJECT + '/databases/(default)/documents/members/' + encodeURIComponent(claims.user_id);
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + tok } }); if (!r.ok) return null;
  const f = (await r.json()).fields || {};
  if (!f.username || !f.active || f.active.booleanValue !== true) return null;
  return f.username.stringValue;
}
/* Friday 4:30 PM: everyone with phone alerts who has not submitted this week gets "send your accomplishment report"; tapping it opens this week's report */
function manilaWeekStart(){
  const d = new Date(Date.now() + 8 * 36e5);
  const w = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() - (w === 0 ? 6 : w - 1));
  return d.toISOString().slice(0, 10);
}
async function weeklyReminder(env){
  const wk = manilaWeekStart();
  const keys = { publicKey: env.VAPID_PUBLIC, privateJwk: env.VAPID_PRIVATE, subject: env.VAPID_SUBJECT };
  const msg = { title: 'Weekly accomplishment report', body: 'It’s Friday 4:30. Send your accomplishment report for this week.', url: './?go=weekly#accomp', tag: 'weekly:' + wk };
  let cursor;
  do {
    const page = await env.SUBS.list({ prefix: 'u:', cursor: cursor }); cursor = page.list_complete ? null : page.cursor;
    for (let i = 0; i < page.keys.length; i += 10){
      await Promise.allSettled(page.keys.slice(i, i + 10).map(async function(k){
        if (await env.SUBS.get('w:' + wk + ':' + k.name.slice(2))) return;   // already submitted this week
        const subs = await getList(env, k.name), gone = [];
        await Promise.allSettled(subs.map(async function(s){
          try { const st = await send(s, msg, keys); if (st === 404 || st === 410) gone.push(s.endpoint); else if (st >= 300) console.error('weekly push status', st); }
          catch (e) { console.error('weekly push error', e && e.message); }
        }));
        if (gone.length) await env.SUBS.put(k.name, JSON.stringify(subs.filter(function(s){ return gone.indexOf(s.endpoint) < 0; })));
      }));
    }
  } while (cursor);
}
async function getList(env, key){ try { return JSON.parse((await env.SUBS.get(key)) || '[]'); } catch (e) { return []; } }

export default {
  async fetch(req, env){
    const cors = corsFor(req, env);
    if (!cors) return new Response('Not allowed', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405, cors);
    const me = await who(req, env); if (!me) return json({ error: 'Please sign in again.' }, 401, cors);
    let body; try { body = await req.json(); } catch (e) { return json({ error: 'Bad request' }, 400, cors); }
    const path = new URL(req.url).pathname;

    // the Facebook Page's posts in an issue's dates (read-only; see fb.js; 5-min cooldown on fresh scans)
    if (path === '/fbposts'){
      let fresh = !!body.fresh;
      if (fresh){
        try { const meta = JSON.parse((await env.SUBS.get('fb:at')) || '{}'); if (meta.at && Date.now() - meta.at < 5 * 60 * 1000) fresh = false; } catch (e) {}
      }
      try { return json(Object.assign({ ok: true }, await fbPosts(env, String(body.from || ''), String(body.to || ''), fresh)), 200, cors); }
      catch (e) { return json({ error: e.message || 'Facebook could not be read.' }, 502, cors); }
    }
    if (path === '/subscribe'){
      const sub = body.sub; if (!sub || !safeEndpoint(sub.endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return json({ error: 'Bad subscription' }, 400, cors);
      const list = (await getList(env, 'u:' + me)).filter(function(s){ return s.endpoint !== sub.endpoint; });
      list.push({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, at: Date.now() });
      await env.SUBS.put('u:' + me, JSON.stringify(list.slice(-6)));   // up to 6 phones/computers per person
      return json({ ok: true }, 200, cors);
    }
    if (path === '/unsubscribe'){
      const list = (await getList(env, 'u:' + me)).filter(function(s){ return s.endpoint !== body.endpoint; });
      await env.SUBS.put('u:' + me, JSON.stringify(list));
      return json({ ok: true }, 200, cors);
    }
    // a weekly accomplishment report was submitted: no Friday 4:30 reminder for that person that week
    if (path === '/weekdone' || path === '/dailydone'){
      const wk = String(body.week || body.date || '');
      if (!/^\d{4}-\d\d-\d\d$/.test(wk)) return json({ error: 'Bad date' }, 400, cors);
      await env.SUBS.put('w:' + wk + ':' + me, '1', { expirationTtl: 10 * 86400 });
      return json({ ok: true }, 200, cors);
    }
    if (path === '/notify'){
      const rlKey = 'rl:' + me + ':' + Math.floor(Date.now() / 60000);
      const rlCount = +(await env.SUBS.get(rlKey)) || 0;
      if (rlCount >= 20) return json({ error: 'Too many alerts sent. Please wait a minute.' }, 429, cors);
      await env.SUBS.put(rlKey, String(rlCount + 1), { expirationTtl: 120 });
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 60);
      const keys = { publicKey: env.VAPID_PUBLIC, privateJwk: env.VAPID_PRIVATE, subject: env.VAPID_SUBJECT };
      const byUser = {}; items.forEach(function(it){ if (it && it.to && it.id && (it.to !== me || (body.test && /^test:/.test(it.id)))) (byUser[it.to] = byUser[it.to] || []).push(it); });
      let sent = 0;
      for (const u of Object.keys(byUser)){
        const subs = await getList(env, 'u:' + u); if (!subs.length) continue;
        const done = await getList(env, 's:' + u), fresh = byUser[u].filter(function(it){ return done.indexOf(String(it.id)) < 0; }).slice(0, 5);
        if (!fresh.length) continue;
        const gone = [], delivered = [];
        for (const it of fresh){
          const msg = { title: String(it.title || 'PIO Overwatch').slice(0, 80), body: String(it.body || '').slice(0, 240), url: safeUrl(it.url), tag: String(it.id).slice(0, 120), from: me };
          let okOne = false;
          for (const s of subs){
            try { const st = await send(s, msg, keys); if (st === 404 || st === 410) gone.push(s.endpoint); else if (st < 300){ sent++; okOne = true; } else console.error('push status', u, st); }
            catch (e) { console.error('push error', u, e && e.message); }
          }
          if (okOne) delivered.push(String(it.id));
        }
        if (delivered.length) await env.SUBS.put('s:' + u, JSON.stringify(done.concat(delivered).slice(-300)));
        if (gone.length) await env.SUBS.put('u:' + u, JSON.stringify(subs.filter(function(s){ return gone.indexOf(s.endpoint) < 0; })));
      }
      return json({ ok: true, sent: sent }, 200, cors);
    }
    return json({ error: 'Not found' }, 404, cors);
  },
  // Cron Triggers (wrangler.toml): every few hours read the Page's newest posts; at 4:30 PM on Fridays remind everyone who has not sent this week's report
  async scheduled(event, env, ctx){
    if (event.cron === '30 8 * * 5' || event.cron === '30 8 * * 1-5'){ ctx.waitUntil(weeklyReminder(env).catch(function(e){ console.log('weekly reminder', e.message); })); return; }
    if (env.FB_TOKEN) ctx.waitUntil(fbScan(env).catch(function(e){ console.log('fb scan', e.message); }));
  }
};
