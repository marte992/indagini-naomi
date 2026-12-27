// Stanze per il multiplayer. Il server fa solo da postino: chi ospita calcola il fantasma,
// gli altri ricevono. Niente nomi, niente dati salvati: chiusa la stanza non resta nulla.
const http = require('http'), crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8787;
const MAXP = 4, MAXROOMS = 500, MAXMSG = 16 * 1024, RATE = 90;
const CH = ['naomi', 'christian', 'cristina', 'stefano'];
const ORIGINS = (process.env.ORIGINS || 'https://indagini-naomi.onrender.com').split(',').map(s => s.trim());
const okOrigin = o => ORIGINS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o || '') && !process.env.RENDER;

const rooms = new Map();
const newCode = () => { let c; do { c = String(crypto.randomInt(1000, 10000)); } while (rooms.has(c)); return c; };
// 4 cifre si indovinano in fretta: dopo 15 codici sbagliati in un minuto quell'indirizzo aspetta (solo in memoria)
const MAXBAD = 15, wrong = new Map();
setInterval(() => wrong.clear(), 60000);
const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
// chi perde il collegamento tiene il posto per un minuto (r.hold), poi esce davvero
const HOLD = +process.env.HOLD || 60000;
const list = r => [...r.p.values(), ...r.hold.values()].map(w => ({ id: w.id, ch: w.ch })).sort((a, b) => a.id - b.id);
const size = r => r.p.size + r.hold.size;
const mkRoom = (code, key) => { const n = { code, key, p: new Map(), hold: new Map(), n: 0, host: 0, lock: false }; rooms.set(code, n); return n; };
const all = (r, o, not) => { const s = JSON.stringify(o); for (const w of r.p.values()) if (w !== not && w.readyState === 1) w.send(s); };
const freeCh = (r, want) => { const used = new Set(list(r).map(w => w.ch)); return CH.includes(want) && !used.has(want) ? want : CH.find(c => !used.has(c)); };

function enter(ws, r, want) {
  ws.ch = freeCh(r, want); ws.id = ++r.n; ws.room = r; r.p.set(ws.id, ws);
  if (!r.host) r.host = ws.id;
  send(ws, { t: 'room', v: 2, code: r.code, key: r.key, id: ws.id, host: r.host, p: list(r) });
  all(r, { t: 'in', id: ws.id, ch: ws.ch }, ws);
}
function leave(ws, bye) {
  const r = ws.room; if (!r) return; ws.room = null; if (r.p.get(ws.id) !== ws) return; r.p.delete(ws.id);
  if (ws.v2 && !bye) { hold(r, ws.id, ws.ch); all(r, { t: 'aw', id: ws.id }); } else drop(r, ws.id);
}
function hold(r, id, ch) { r.hold.set(id, { id, ch, k: setTimeout(() => { if (r.hold.delete(id)) drop(r, id); }, HOLD) }); }
function drop(r, id) {
  if (!size(r)) { if (rooms.get(r.code) === r) rooms.delete(r.code); return; }
  if (r.host === id) r.host = [...r.p.keys(), ...r.hold.keys()][0];      // chi ospitava è uscito: tocca al più anziano
  all(r, { t: 'out', id, host: r.host });
}
// chi torna riprende il suo posto. Se il server si è riavviato la stanza non c'è più: la ricrea il primo che torna
function back(ws, m, ip) {
  const bad = () => { wrong.set(ip, (wrong.get(ip) || 0) + 1); send(ws, { t: 'err', e: 'gone' }); };
  const code = String(m.code || ''), key = String(m.key || ''), id = m.id, okId = i => Number.isInteger(i) && i > 0 && i < 1e6;
  if (!/^[1-9]\d{3}$/.test(code) || !/^[0-9a-f]{24}$/.test(key) || !okId(id) || !CH.includes(m.ch) || (wrong.get(ip) || 0) >= MAXBAD) return bad();
  let r = rooms.get(code);
  if (!r) {
    if (rooms.size >= MAXROOMS) return bad();
    r = mkRoom(code, key); r.lock = !!m.lock; r.n = id; r.host = id; const used = new Set([m.ch]);
    for (const q of Array.isArray(m.p) ? m.p.slice(0, MAXP - 1) : []) if (q && okId(q.id) && q.id !== id && !r.hold.has(q.id) && CH.includes(q.ch) && !used.has(q.ch)) { used.add(q.ch); hold(r, q.id, q.ch); r.n = Math.max(r.n, q.id); if (q.id === m.host) r.host = q.id; }
    ws.ch = m.ch;
  } else {
    if (r.key !== key) return bad();
    const old = r.p.get(id), h = r.hold.get(id); if (!old && !h) return bad();
    if (old) { old.room = null; old.terminate(); } else { clearTimeout(h.k); r.hold.delete(id); }
    ws.ch = (old || h).ch;
  }
  ws.id = id; ws.room = r; r.p.set(id, ws);
  send(ws, { t: 'back', host: r.host, p: list(r), aw: [...r.hold.keys()] }); all(r, { t: 'bk', id }, ws);
}

const srv = http.createServer((q, s) => { s.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }); s.end('ok'); });
const wss = new WebSocketServer({ server: srv, maxPayload: MAXMSG, verifyClient: i => okOrigin(i.origin) });
wss.on('connection', (ws, q) => {
  const ip = String(q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim();
  ws.alive = true; ws.tk = RATE;
  ws.on('pong', () => ws.alive = true);
  ws.on('error', () => {});
  ws.on('close', () => leave(ws));
  ws.on('message', (buf, bin) => {
    if (bin || --ws.tk < 0) return;                       // troppi messaggi: si scartano fino al secondo dopo
    ws.last = Date.now();
    let m; try { m = JSON.parse(buf); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'pi') return send(ws, { t: 'po' });
    const r = ws.room; if (!r) ws.v2 = m.v >= 2;
    if (m.t === 're' && !r) back(ws, m, ip);
    else if (m.t === 'new' && !r) {
      if (rooms.size >= MAXROOMS) return send(ws, { t: 'err', e: 'full' });
      const n = mkRoom(newCode(), crypto.randomBytes(12).toString('hex')); enter(ws, n, m.ch);
    } else if (m.t === 'join' && !r) {
      if ((wrong.get(ip) || 0) >= MAXBAD) return send(ws, { t: 'err', e: 'slow' });
      const n = rooms.get(String(m.code || ''));
      if (!n) { wrong.set(ip, (wrong.get(ip) || 0) + 1); return send(ws, { t: 'err', e: 'code' }); }
      if (size(n) >= MAXP) return send(ws, { t: 'err', e: 'max' });
      if (n.lock) return send(ws, { t: 'err', e: 'lock' });
      enter(ws, n, m.ch);
    } else if (!r) return;
    else if (m.t === 'ch') {
      if (!CH.includes(m.ch) || list(r).some(w => w.id !== ws.id && w.ch === m.ch)) return send(ws, { t: 'ch', id: ws.id, ch: ws.ch });
      ws.ch = m.ch; all(r, { t: 'ch', id: ws.id, ch: ws.ch });
    } else if (m.t === 'lock') { if (r.host === ws.id) r.lock = !!m.v; }
    else if (m.t === 'bye') leave(ws, true);
    else if (m.t === 'm' && m.d && typeof m.d === 'object') {
      const o = { t: 'm', f: ws.id, d: m.d };
      if (m.to) { const w = r.p.get(m.to); if (w) send(w, o); } else all(r, o, ws);
    }
  });
});
setInterval(() => { for (const w of wss.clients) w.tk = RATE; }, 1000);
setInterval(() => { for (const w of wss.clients) { if (!w.alive || w.v2 && w.room && Date.now() - w.last > 90000) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 20000);
srv.listen(PORT, () => console.log('Stanze pronte sulla porta ' + PORT));
