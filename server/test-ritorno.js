// Prova del riaggancio: avvia il server con HOLD=1500, poi "node test-ritorno.js"
const WebSocket = require('ws'), assert = require('assert');
const URL = process.env.URL_WS || 'ws://127.0.0.1:8787', W = t => new Promise(r => setTimeout(r, t));
const cl = () => new Promise(ok => { const w = new WebSocket(URL, { origin: 'http://127.0.0.1:8765' }); w.L = []; w.on('message', b => w.L.push(JSON.parse(b))); w.on('error', () => {}); w.s = o => w.send(JSON.stringify(o)); w.on('open', () => ok(w)); });
const got = async (w, t) => { for (let i = 0; i < 80; i++) { const k = w.L.findIndex(m => m.t === t); if (k >= 0) return w.L.splice(k, 1)[0]; await W(50); } throw Error('manca ' + t + ' ' + JSON.stringify(w.L)); };
(async () => {
  const a = await cl(); a.s({ t: 'new', ch: 'naomi', v: 2 }); const R = await got(a, 'room');
  let b = await cl(); b.s({ t: 'join', code: R.code, ch: 'stefano', v: 2 }); const Rb = await got(b, 'room'); a.s({ t: 'lock', v: true });
  const re = { t: 're', v: 2, code: R.code, key: R.key, id: Rb.id, ch: 'stefano', host: R.id, lock: true, p: [{ id: R.id, ch: 'naomi' }] };
  b.terminate(); assert.equal((await got(a, 'aw')).id, Rb.id);
  const x = await cl(); x.s({ ...re, key: 'f'.repeat(24) }); assert.equal((await got(x, 'err')).e, 'gone'); x.close();
  b = await cl(); b.s(re); const k = await got(b, 'back'); assert.equal(k.host, R.id); assert.equal(k.p.length, 2); assert.equal((await got(a, 'bk')).id, Rb.id);
  a.s({ t: 'm', d: { k: 'y' } }); assert.equal((await got(b, 'm')).f, R.id);
  const b2 = await cl(); b2.s(re); await got(b2, 'back'); await got(a, 'bk'); await W(200); assert(!a.L.some(m => m.t === 'aw' || m.t === 'out'));   // il vecchio collegamento era ancora aperto
  a.terminate(); await got(b2, 'aw'); const o = await got(b2, 'out'); assert.equal(o.host, Rb.id);     // non è tornato: la stanza passa di mano
  b2.s({ t: 'bye' }); await W(100);
  const c = await cl(); c.s({ ...re, id: 2 }); const q = await got(c, 'back'); assert.equal(q.host, 1); assert.deepEqual(q.aw, [1]);   // server riavviato
  const d = await cl(); d.s({ ...re, id: 1, ch: 'naomi', p: [] }); assert.equal((await got(d, 'back')).aw.length, 0); await got(c, 'bk');
  c.s({ t: 'bye' }); d.s({ t: 'bye' }); await W(100); console.log('RITORNO OK'); process.exit();
})().catch(e => { console.error('ERRORE', e); process.exit(1); });
