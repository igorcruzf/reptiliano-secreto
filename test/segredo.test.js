// O que cada celular recebe não pode depender do que aquela pessoa não sabe. O teste embaralha tudo o que é segredo para ela
// (papéis, pilha, lixo, mão dos outros, votos fechados) e compara: a visão tem que sair idêntica.
const test = require('node:test');
const assert = require('node:assert/strict');
const { table, playOut, dice, R } = require('./mesa.js');

const flip = (o) => (o === 'motor' ? 'estufa' : 'motor');

/** O mesmo momento, com todo segredo que `me` não conhece trocado por outro. */
function scramble(st, me) {
  const x = structuredClone(st);
  const role = st.roles[me];
  const known = new Set(me ? [me] : []);
  if (role === 'reptile' || (role === 'chief' && st.total <= 6)) for (const id of Object.keys(st.roles)) known.add(id); // sabe de todo mundo
  // quem ela examinou: o sangue tem que continuar o mesmo, mas Reptiliano pode virar Basilisco
  const cold = (r) => r !== 'crew';
  const seen = new Set(st.exams.filter((e) => e.by === me).map((e) => e.who));
  for (const id of Object.keys(x.roles)) if (!known.has(id)) x.roles[id] = seen.has(id) ? (cold(st.roles[id]) ? (st.roles[id] === 'chief' ? 'reptile' : 'chief') : 'crew') : cold(st.roles[id]) ? 'crew' : 'chief';
  x.deck = x.deck.map(flip);
  x.discard = x.discard.map(flip);
  const mine = (st.phase === 'orders' && st.captain === me) || (['choice', 'button'].includes(st.phase) && st.engineer === me);
  if (!mine) x.hand = x.hand.map(flip);
  if (x.radar && x.radar.by !== me) x.radar.cards = x.radar.cards.map(flip);
  if (st.phase === 'vote') for (const id of Object.keys(x.votes)) if (id !== me) x.votes[id] = !x.votes[id];
  x.history = x.history.map((r) => ({ ...r, drawn: r.drawn && r.drawn.map(flip), captainDropped: r.captainDropped && flip(r.captainDropped) }));
  return x;
}

for (const n of [5, 7, 10]) {
  test(`com ${n} pessoas, nenhuma tela depende de um segredo que não é dela, em nenhuma fase`, () => {
    const phases = new Set();
    for (let k = 0; k < 14; k++) {
      const t = table(n, `seg${n}x${k}`);
      t.act('ana', 'start');
      playOut(t, dice(77 * n + k), () => {
        if (t.st.phase === 'end') return;
        phases.add(t.st.phase);
        for (const id of ['', ...t.ids]) assert.deepEqual(R.viewFor(scramble(t.st, id), id, t.d.roster, () => true), t.view(id), `${id || 'a tela da mesa'} em ${t.st.phase}`);
      });
    }
    for (const p of ['command', 'vote', 'orders', 'choice', 'power']) assert.ok(phases.has(p), p);
  });
}

test('a tela da mesa nunca recebe papel, carta, voto fechado nem resultado', () => {
  const t = table(8, 'tela');
  t.act('ana', 'start');
  playOut(t, dice(5), () => {
    if (t.st.phase === 'end') return;
    const v = t.view('');
    assert.deepEqual([v.role, v.allies, v.hand, v.exams, v.radar, v.myVote, v.history], [null, [], null, [], null, null, null]);
    assert.ok(v.players.every((p) => p.role === null));
    assert.ok(!/"(crew|reptile|chief)"/.test(JSON.stringify(v)), 'nenhum papel em lugar nenhum');
  });
  assert.ok(t.view('').players.filter((p) => p.playing).every((p) => p.role), 'no fim, todo mundo se revela');
  assert.ok(t.view('').history.length);
});
