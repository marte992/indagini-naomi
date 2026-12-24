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
const list = r => [...r.p.values()].map(w => ({ id: w.id, ch: w.ch }));
const all = (r, o, not) => { const s = JSON.stringify(o); for (const w of r.p.values()) if (w !== not && w.readyState === 1) w.send(s); };
const freeCh = (r, want) => { const used = new Set([...r.p.values()].map(w => w.ch)); return CH.includes(want) && !used.has(want) ? want : CH.find(c => !used.has(c)); };

function enter(ws, r, want) {
  ws.ch = freeCh(r, want); ws.id = ++r.n; ws.room = r; r.p.set(ws.id, ws);
  if (!r.host) r.host = ws.id;
  send(ws, { t: 'room', code: r.code, id: ws.id, host: r.host, p: list(r) });
  all(r, { t: 'in', id: ws.id, ch: ws.ch }, ws);
}
function leave(ws) {
  const r = ws.room; if (!r) return; ws.room = null; r.p.delete(ws.id);
  if (!r.p.size) { rooms.delete(r.code); return; }
  if (r.host === ws.id) r.host = [...r.p.keys()][0];      // chi ospitava è uscito: tocca al più anziano
  all(r, { t: 'out', id: ws.id, host: r.host });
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
    let m; try { m = JSON.parse(buf); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const r = ws.room;
    if (m.t === 'new' && !r) {
      if (rooms.size >= MAXROOMS) return send(ws, { t: 'err', e: 'full' });
      const n = { code: newCode(), p: new Map(), n: 0, host: 0, lock: false }; rooms.set(n.code, n); enter(ws, n, m.ch);
    } else if (m.t === 'join' && !r) {
      if ((wrong.get(ip) || 0) >= MAXBAD) return send(ws, { t: 'err', e: 'slow' });
      const n = rooms.get(String(m.code || ''));
      if (!n) { wrong.set(ip, (wrong.get(ip) || 0) + 1); return send(ws, { t: 'err', e: 'code' }); }
      if (n.p.size >= MAXP) return send(ws, { t: 'err', e: 'max' });
      if (n.lock) return send(ws, { t: 'err', e: 'lock' });
      enter(ws, n, m.ch);
    } else if (!r) return;
    else if (m.t === 'ch') {
      if (!CH.includes(m.ch) || [...r.p.values()].some(w => w !== ws && w.ch === m.ch)) return send(ws, { t: 'ch', id: ws.id, ch: ws.ch });
      ws.ch = m.ch; all(r, { t: 'ch', id: ws.id, ch: ws.ch });
    } else if (m.t === 'lock') { if (r.host === ws.id) r.lock = !!m.v; }
    else if (m.t === 'bye') leave(ws);
    else if (m.t === 'm' && m.d && typeof m.d === 'object') {
      const o = { t: 'm', f: ws.id, d: m.d };
      if (m.to) { const w = r.p.get(m.to); if (w) send(w, o); } else all(r, o, ws);
    }
  });
});
setInterval(() => { for (const w of wss.clients) w.tk = RATE; }, 1000);
setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 20000);
srv.listen(PORT, () => console.log('Stanze pronte sulla porta ' + PORT));
