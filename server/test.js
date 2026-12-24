// Prova del server: avvialo con "npm start", poi "npm test"
const WebSocket = require('ws'), assert = require('assert');
const URL = process.env.URL_WS || 'ws://127.0.0.1:8787';
const cl = origin => new Promise((ok, no) => { const w = new WebSocket(URL, { origin: origin || 'http://127.0.0.1:8765' }), q = [], wt = []; w.on('message', b => { const m = JSON.parse(b); wt.length ? wt.shift()(m) : q.push(m); }); w.next = () => q.length ? Promise.resolve(q.shift()) : new Promise((r, n) => { const t = setTimeout(() => n(Error('nessuna risposta')), 3000); wt.push(m => { clearTimeout(t); r(m); }); }); w.s = o => w.send(JSON.stringify(o)); w.on('open', () => ok(w)); w.on('error', no); });
(async () => {
  await assert.rejects(cl('https://sito-estraneo.example')); 
  const a = await cl(); a.s({ t: 'new', ch: 'naomi' }); const ra = await a.next(); assert.match(ra.code, /^[1-9][0-9]{3}$/); assert.equal(ra.host, ra.id);
  const b = await cl(); b.s({ t: 'join', code: '0000' }); assert.equal((await b.next()).e, 'code');
  b.s({ t: 'join', code: ra.code, ch: 'naomi' }); const rb = await b.next(); assert.notEqual(rb.p.find(p => p.id === rb.id).ch, 'naomi'); assert.equal((await a.next()).t, 'in');
  b.s({ t: 'ch', ch: 'naomi' }); assert.notEqual((await b.next()).ch, 'naomi');
  b.s({ t: 'ch', ch: 'stefano' }); assert.equal((await b.next()).ch, 'stefano'); assert.equal((await a.next()).ch, 'stefano');
  a.s({ t: 'm', d: { k: 'x', v: 1 } }); assert.deepEqual(await b.next(), { t: 'm', f: ra.id, d: { k: 'x', v: 1 } });
  const c = await cl(), d = await cl(), e = await cl();
  for (const w of [c, d]) { w.s({ t: 'join', code: ra.code }); assert.equal((await w.next()).t, 'room'); await a.next(); await b.next(); }
  await c.next(); e.s({ t: 'join', code: ra.code }); assert.equal((await e.next()).e, 'max');
  d.close(); for (const w of [a, b, c]) assert.equal((await w.next()).t, 'out');
  b.s({ t: 'lock', v: true }); e.s({ t: 'join', code: ra.code }); assert.equal((await e.next()).t, 'room'); e.close(); for (const w of [a, b, c]) { await w.next(); await w.next(); }
  a.s({ t: 'lock', v: true }); await new Promise(r => setTimeout(r, 100)); const f = await cl(); f.s({ t: 'join', code: ra.code }); assert.equal((await f.next()).e, 'lock');
  a.close(); const o = await b.next(); assert.equal(o.t, 'out'); assert.equal(o.host, rb.id);
  b.send('non json'); b.s({ t: 'm', d: 5 }); b.s({ t: 'ch', ch: 'cristina' }); await b.next();
  const g = await cl(); let last; for (let i = 0; i < 16; i++) { g.s({ t: 'join', code: '0000' }); last = (await g.next()).e; } assert.equal(last, 'slow'); g.close();
  for (const w of [b, c, f]) w.close(); console.log('SERVER OK');
})().catch(e => { console.error('ERRORE', e); process.exit(1); });
