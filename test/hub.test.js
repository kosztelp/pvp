import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../docs/engine/room.js';
import { serve } from '../docs/engine/hub.js';
const ch = (r) => { const w = { readyState: 1, got: [], send(d) { this.got.push(JSON.parse(d)); }, close() {} }; serve(r, w, () => ({ url: 'u', qr: 'q' })); w.say = (m) => w.onmessage(typeof m === 'string' ? m : JSON.stringify(m)); w.last = (m) => w.got.findLast((x) => x.m === m); return w; };
test('képernyő, telefon és szemét ugyanazon a csatornatípuson', () => {
  const r = new Room('ABCD'), tv = ch(r), a = ch(r), b = ch(r); for (const x of ['', '{', 'null', '5', '[]', 'x'.repeat(70000)]) a.say(x);
  tv.say({ m: 'screen' }); assert.equal(tv.last('room').url, 'u'); a.say({ m: 'peek' }); assert.equal(a.last('peek').c, 0);
  a.say({ m: 'join' }); assert.equal(a.last('you').name, '1. játékos'); b.say({ m: 'join', name: 'Éva' }); assert.equal(b.last('you').name, 'Éva');
  b.say({ m: 'cmd', c: 'start', id: 'sumo' }); assert.equal(r.phase, 'lobby'); tv.say({ m: 'cmd', c: 'start', id: 'sumo' }); assert.equal(r.phase, 'intro'); tv.say({ m: 'cmd', c: 'quit' });
  a.say({ m: 'leave' }); assert.equal(r.players.length, 1); b.onclose(); assert.equal(r.players[0].ws, null); tv.onclose(); assert.equal(r.screens.size, 0);
});
