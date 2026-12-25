// As regras, sem rede: o manual, ponto por ponto.
const test = require('node:test');
const assert = require('node:assert/strict');
const { table, usePower, R } = require('./mesa.js');

const start = (n, seed) => { const t = table(n, seed); t.act('ana', 'start'); return t; };
/** Repete partidas até uma chegar na situação `ok`. As regras sorteiam, e o teste não escolhe as cartas. */
function find(n, play, ok, tries = 400) {
  for (let i = 0; i < tries; i++) { const t = start(n, `s${i}x`); try { play(t); } catch (e) { if (!/^pare/.test(e.message)) throw e; } if (ok(t)) return t; }
  throw new Error('não achei a situação');
}
/** Joga rodadas que ligam `order` sempre que der, até a condição, sem eleger o Basilisco. */
function until(t, order, cond, { safe = true } = {}) {
  for (let k = 0; k < 60 && t.st.phase !== 'end' && !cond(t); k++) {
    if (t.st.phase === 'power') { usePower(t, (l) => l.find((id) => id !== t.chief) || l[0]); continue; }
    const cap = t.st.holder || t.alive().find((id) => t.can(id).some((x) => !safe || x !== t.chief));
    t.round(cap, t.can(cap).find((x) => !safe || x !== t.chief), order);
  }
}

test('os papéis fecham com o manual, de 5 a 10 pessoas', () => {
  const want = { 5: [3, 1], 6: [4, 1], 7: [4, 2], 8: [5, 2], 9: [5, 3], 10: [6, 3] };
  for (let n = 5; n <= 10; n++) {
    const t = start(n);
    assert.deepEqual([t.who('crew').length, t.who('reptile').length, t.who('chief').length], [...want[n], 1]);
    assert.equal(t.st.deck.length, 17);
    assert.equal(t.st.deck.filter((x) => x === 'motor').length, 6);
  }
});

test('com quatro pessoas não começa, e só quem organiza começa', () => {
  const t = table(4);
  assert.throws(() => t.act('ana', 'start'), /pelo menos 5/);
  assert.throws(() => table(5).act('bruno', 'start'), /organiza/);
});

test('quem conhece quem: os Reptilianos, sempre; o Basilisco, só com 5 ou 6', () => {
  for (let n = 5; n <= 10; n++) {
    const t = start(n);
    for (const id of t.who('crew')) assert.deepEqual(t.view(id).allies, []);
    for (const id of t.who('reptile')) assert.equal(t.view(id).allies.length, R.REPTILES[n], `Reptiliano com ${n}`);
    assert.equal(t.view(t.chief).allies.length, n <= 6 ? 1 : 0, `Basilisco com ${n}`);
  }
});

test('ninguém chama a si mesmo, nem alguém fora da mesa, e a dupla volta atrás sem custo', () => {
  const t = start(5);
  assert.throws(() => t.act('ana', 'propose', { who: 'ana' }), /outra pessoa/);
  assert.throws(() => t.act('ana', 'propose', { who: 'zeca' }), /nave/);
  t.act('ana', 'propose', { who: 'bruno' });
  t.act('carla', 'vote', { yes: true });
  assert.throws(() => t.act('bruno', 'withdraw'), /quepe/);
  t.act('ana', 'withdraw');
  assert.equal(t.st.phase, 'command');
  assert.equal(t.st.revolt, 0);
  assert.deepEqual(t.st.votes, {});
});

test('os votos abrem juntos, com o último; antes disso ninguém vê voto nenhum', () => {
  const t = start(5);
  t.act('ana', 'propose', { who: 'bruno' });
  for (const id of ['ana', 'bruno', 'carla', 'davi']) t.act(id, 'vote', { yes: id !== 'davi' });
  for (const id of [...t.ids, '']) { const v = t.view(id); assert.equal(v.phase, 'vote'); assert.equal(v.last, null); assert.equal(v.myVote, id === '' || id === 'edu' ? null : id !== 'davi'); assert.equal(v.players.filter((p) => p.voted).length, 4); }
  t.act('davi', 'vote', { yes: null }); // tirou o voto da mesa
  assert.equal(t.view('').players.filter((p) => p.voted).length, 3);
  t.act('edu', 'vote', { yes: true });
  t.act('davi', 'vote', { yes: false });
  assert.equal(t.st.phase, 'orders');
  assert.deepEqual(t.view('').last.votes, { ana: true, bruno: true, carla: true, davi: false, edu: true });
});

test('empate não passa, e o Motim anda', () => {
  const t = start(6);
  t.act('ana', 'propose', { who: 'bruno' });
  t.voteAll(3);
  assert.equal(t.st.phase, 'command');
  assert.equal(t.st.last.passed, false);
  assert.equal(t.st.revolt, 1);
  assert.equal(t.st.elected, null);
  const m = start(6);
  m.act('ana', 'propose', { who: 'bruno' });
  m.voteAll(4);
  assert.equal(m.st.phase, 'orders');
});

test('na terceira tentativa sem ordem vem o Motim: liga a de cima, sem poder, e os limites caem', () => {
  const t = start(9, 'mot');
  t.round('ana', 'bruno', 'motor');
  while (t.st.phase === 'power') usePower(t);
  const free = t.st.holder || 'carla';
  for (let k = 0; k < 2; k++) { const cap = k ? 'carla' : free; t.act(cap, 'propose', { who: t.can(cap)[0] }); t.voteAll(0); }
  assert.equal(t.st.revolt, 2);
  assert.ok(t.st.elected);
  const before = { motor: t.st.motor, estufa: t.st.estufa, top: t.st.deck[0], pile: t.st.deck.length };
  t.act('davi', 'propose', { who: t.can('davi')[0] });
  t.voteAll(0);
  assert.equal(t.st[before.top], before[before.top] + 1);
  assert.equal(t.st.deck.length, before.pile - 1);
  assert.equal(t.st.phase, 'command', 'sem poder para ninguém');
  assert.equal(t.st.revolt, 0);
  assert.equal(t.st.elected, null);
  assert.equal(t.view('').revolted, true);
});

test('o Motim só zera quando uma ordem liga, e não quando uma dupla passa', () => {
  const t = start(7);
  t.act('ana', 'propose', { who: 'bruno' });
  t.voteAll(0);
  t.elect('carla', 'davi');
  assert.equal(t.st.revolt, 1);
  t.act('carla', 'drop', { i: 0 });
  assert.equal(t.st.revolt, 1);
  t.act('davi', 'enact', { i: 0 });
  assert.equal(t.st.revolt, 0);
});

test('a última dupla eleita não pode ser Engenheiro; com cinco na nave, só o último Engenheiro', () => {
  const t = find(7, (x) => x.round('ana', 'bruno', 'motor'), (x) => x.st.motor === 1);
  assert.throws(() => t.act('carla', 'propose', { who: 'bruno' }), /última dupla/);
  assert.throws(() => t.act('carla', 'propose', { who: 'ana' }), /última dupla/);
  t.act('bruno', 'propose', { who: 'carla' }); // comandar pode
  const c = find(5, (x) => x.round('ana', 'bruno', 'motor'), (x) => x.st.motor === 1);
  assert.throws(() => c.act('carla', 'propose', { who: 'bruno' }), /última dupla/);
  c.act('carla', 'propose', { who: 'ana' });
});

test('uma dupla recusada não vira limite', () => {
  const t = start(7);
  t.act('ana', 'propose', { who: 'bruno' });
  t.voteAll(0);
  t.act('carla', 'propose', { who: 'bruno' });
  assert.equal(t.st.phase, 'vote');
});

test('três ordens para o Capitão, duas para o Engenheiro, uma ligada, duas no lixo', () => {
  const t = start(7);
  t.elect('ana', 'bruno');
  const hand = [...t.st.hand];
  assert.equal(hand.length, 3);
  assert.throws(() => t.act('bruno', 'drop', { i: 0 }), /Capitão/);
  assert.throws(() => t.act('ana', 'drop', { i: 3 }), /Escolha/);
  t.act('ana', 'drop', { i: 1 });
  assert.deepEqual(t.st.hand, [hand[0], hand[2]]);
  assert.throws(() => t.act('ana', 'enact', { i: 0 }), /Engenheiro/);
  t.act('bruno', 'enact', { i: 1 });
  assert.equal(t.st[hand[2]], 1);
  assert.deepEqual(t.st.discard, [hand[1], hand[0]]);
  assert.equal(t.st.deck.length, 14);
});

test('os poderes saem na Estufa certa em cada tamanho de mesa', () => {
  const want = { 5: [null, null, 'radar', 'eject', 'eject'], 6: [null, null, 'radar', 'eject', 'eject'], 7: [null, 'exam', 'pass', 'eject', 'eject'], 8: [null, 'exam', 'pass', 'eject', 'eject'], 9: ['exam', 'exam', 'pass', 'eject', 'eject'], 10: ['exam', 'exam', 'pass', 'eject', 'eject'] };
  for (let n = 5; n <= 10; n++) {
    const got = [];
    const t = find(n, (x) => { got.length = 0; until(x, 'estufa', (y) => { if (y.st.phase === 'power') got[y.st.estufa - 1] = y.st.power; else if (y.st.estufa && got[y.st.estufa - 1] === undefined) got[y.st.estufa - 1] = null; return y.st.estufa === 5 && y.st.phase === 'power'; }); }, (x) => x.st.estufa === 5 && x.st.phase === 'power');
    assert.deepEqual(got, want[n], `${n} pessoas`);
    assert.equal(t.st.power, 'eject');
  }
});

test('exame: só quem fez vê o resultado, que diz o sangue e não o cargo, e ninguém é examinado duas vezes', () => {
  for (const alvo of ['chief', 'reptile', 'crew']) {
    const t = find(9, (x) => { const cap = x.who('crew')[0]; x.round(cap, x.can(cap)[0], 'estufa'); }, (x) => x.st.phase === 'power');
    const { captain } = t.st;
    const who = t.who(alvo).find((id) => id !== captain);
    assert.throws(() => t.act(captain, 'exam', { who: captain }), /outra pessoa/);
    assert.throws(() => t.act(who, 'exam', { who: captain }), /Capitão/);
    t.act(captain, 'exam', { who });
    assert.deepEqual(t.view(captain).exams, [{ who, cold: alvo !== 'crew' }]);
    for (const id of ['', ...t.ids]) if (id !== captain) assert.deepEqual(t.view(id).exams, []);
    assert.deepEqual(t.view('').scene, { n: 1, kind: 'exam', by: captain, who });
    until(t, 'estufa', (x) => x.st.phase === 'power' && x.st.power === 'exam');
    if (t.st.power === 'exam' && t.st.captain !== who) assert.throws(() => t.act(t.st.captain, 'exam', { who }), /já fez/);
  }
});

test('radar: três de cima, sem mudar nada, só para quem usou, e some quando a pilha anda', () => {
  const t = find(5, (x) => until(x, 'estufa', (y) => y.st.phase === 'power'), (x) => x.st.power === 'radar');
  const { captain } = t.st;
  const top = t.st.deck.slice(0, 3);
  t.act(captain, 'radar');
  assert.deepEqual(t.view(captain).radar, top);
  assert.deepEqual(t.st.deck.slice(0, 3), top);
  for (const id of ['', ...t.ids]) if (id !== captain) assert.equal(t.view(id).radar, null);
  const cap = t.alive().find((id) => t.can(id).some((x) => x !== t.chief));
  t.act(cap, 'propose', { who: t.can(cap).find((x) => x !== t.chief) });
  assert.deepEqual(t.view(captain).radar, top);
  t.voteAll();
  assert.deepEqual(t.st.hand, top);
  assert.equal(t.view(captain).radar, null);
});

test('troca de comando: o quepe é de quem foi escolhido, por uma votação só', () => {
  const t = find(7, (x) => until(x, 'estufa', (y) => y.st.power === 'pass'), (x) => x.st.power === 'pass');
  const { captain } = t.st;
  const who = t.alive().find((id) => id !== captain && t.can(id).length);
  t.act(captain, 'pass', { who });
  assert.equal(t.view('').holder, who);
  const other = t.alive().find((id) => id !== who);
  assert.throws(() => t.act(other, 'propose', { who }), /O quepe está com/);
  t.act(who, 'propose', { who: t.can(who)[0] });
  t.voteAll(0);
  assert.equal(t.st.holder, null);
  t.act(other, 'propose', { who: t.can(other)[0] });
});

test('troca de comando: se quem ganhou o quepe sumiu, outra pessoa segue', () => {
  const t = find(7, (x) => until(x, 'estufa', (y) => y.st.power === 'pass'), (x) => x.st.power === 'pass');
  const { captain } = t.st;
  const who = t.alive().find((id) => id !== captain && id !== 'ana');
  t.act(captain, 'pass', { who });
  t.act('ana', '$away', { player: who });
  const other = t.alive().find((id) => id !== who);
  t.act(other, 'propose', { who: t.can(other).find((x) => x !== who) });
  assert.equal(t.st.phase, 'vote');
});

test('mandar pro espaço: quem sai não vota nem joga, e o papel só aparece se for o Basilisco', () => {
  const t = find(7, (x) => until(x, 'estufa', (y) => y.st.power === 'eject'), (x) => x.st.power === 'eject');
  const who = t.alive().find((id) => id !== t.st.captain && id !== t.chief);
  t.act(t.st.captain, 'eject', { who });
  assert.equal(t.st.phase, 'command');
  for (const id of ['', ...t.ids]) assert.ok(t.view(id).players.every((p) => p.role === null));
  assert.throws(() => t.act(who, 'propose', { who: t.alive()[0] }), /nave/);
  const cap = t.alive().find((id) => t.can(id).length);
  t.act(cap, 'propose', { who: t.can(cap)[0] });
  assert.throws(() => t.act(who, 'vote', { yes: true }), /nave/);
  t.voteAll(0);
  assert.equal(t.st.phase, 'command', 'os votos abrem sem quem saiu');

  const b = find(7, (x) => until(x, 'estufa', (y) => y.st.power === 'eject' && y.st.captain !== y.chief), (x) => x.st.power === 'eject' && x.st.captain !== x.chief);
  b.act(b.st.captain, 'eject', { who: b.chief });
  assert.deepEqual([b.st.phase, b.st.won, b.st.why], ['end', 'crew', 'ejected']);
  assert.ok(b.view('').players.every((p) => p.role));
});

test('o Basilisco eleito Engenheiro com três Estufas vence; antes disso, não; e quem passa fica provado', () => {
  const t = start(7);
  t.elect(t.ids.find((id) => id !== t.chief), t.chief);
  assert.equal(t.st.phase, 'orders');
  assert.deepEqual(t.st.cleared, []);
  const hot = find(7, (x) => until(x, 'estufa', (y) => y.st.estufa === 3 && y.st.phase === 'command'), (x) => x.st.estufa === 3 && x.st.phase === 'command' && !R.barred(x.st).includes(x.chief) && x.st.holder !== x.chief);
  const cap = hot.st.holder || hot.alive().find((id) => id !== hot.chief);
  const ok = hot.can(cap).find((id) => id !== hot.chief);
  hot.elect(cap, ok);
  assert.deepEqual(hot.st.cleared, [ok]);
  assert.equal(hot.st.phase, 'orders');
  const again = find(7, (x) => until(x, 'estufa', (y) => y.st.estufa === 3 && y.st.phase === 'command'), (x) => x.st.estufa === 3 && x.st.phase === 'command' && !R.barred(x.st).includes(x.chief) && x.st.holder !== x.chief);
  again.elect(again.st.holder || again.alive().find((id) => id !== again.chief), again.chief);
  assert.deepEqual([again.st.phase, again.st.won, again.st.why], ['end', 'reptiles', 'elected']);
});

test('cinco Motores: Tripulação. Seis Estufas: Reptilianos', () => {
  const m = find(6, (x) => until(x, 'motor', () => false), (x) => x.st.motor === 5);
  assert.deepEqual([m.st.phase, m.st.won, m.st.why], ['end', 'crew', 'motor']);
  const e = find(6, (x) => until(x, 'estufa', () => false), (x) => x.st.estufa === 6);
  assert.deepEqual([e.st.phase, e.st.won, e.st.why], ['end', 'reptiles', 'estufa']);
});

const hotButton = () => {
  const t = find(8, (x) => until(x, 'estufa', (y) => y.st.estufa === 5 && y.st.phase === 'command'), (x) => x.st.estufa === 5 && x.st.phase === 'command');
  const cap = t.st.holder || t.alive().find((id) => t.can(id).some((x) => x !== t.chief));
  t.elect(cap, t.can(cap).find((x) => x !== t.chief));
  t.act(t.st.captain, 'drop', { i: 0 });
  return t;
};

test('botão vermelho: só depois da 5ª Estufa, com os dois querendo, e conta para o Motim', () => {
  const cedo = start(7);
  cedo.elect('ana', 'bruno');
  cedo.act('ana', 'drop', { i: 0 });
  assert.throws(() => cedo.act('bruno', 'press'), /5ª Estufa/);

  const t = hotButton();
  const { captain, engineer } = t.st;
  assert.throws(() => t.act(captain, 'press'), /Engenheiro/);
  t.act(engineer, 'press');
  assert.throws(() => t.act(engineer, 'answer', { yes: true }), /Capitão/);
  const before = { motor: t.st.motor, estufa: t.st.estufa };
  t.act(captain, 'answer', { yes: true });
  assert.equal(t.st.phase, 'command');
  assert.equal(t.st.revolt, 1);
  assert.deepEqual({ motor: t.st.motor, estufa: t.st.estufa }, before);
  assert.equal(t.view('').scene.kind, 'button');
  assert.equal(t.st.hand.length, 0);
  assert.deepEqual(t.st.elected, [captain, engineer], 'a dupla foi eleita, e o limite vale');
});

test('botão vermelho: se o Capitão não quiser, o Engenheiro liga uma das duas e não pede de novo', () => {
  const t = hotButton();
  t.act(t.st.engineer, 'press');
  t.act(t.st.captain, 'answer', { yes: false });
  assert.equal(t.st.phase, 'choice');
  assert.equal(t.st.hand.length, 2);
  assert.throws(() => t.act(t.st.engineer, 'press'), /já disse/);
  t.act(t.st.engineer, 'enact', { i: 0 });
  assert.equal(t.st.hand.length, 0);
});

test('com menos de três ordens, o lixo volta e nada se perde', () => {
  const t = start(8, 'emb');
  let mixed = 0;
  for (let k = 0; k < 40 && t.st.phase !== 'end'; k++) {
    const pile = t.st.deck.length;
    until(t, k % 2 ? 'motor' : 'estufa', (x) => x.st.phase === 'command' && x.st.deck.length !== pile);
    if (t.st.phase === 'end') break;
    if (t.st.deck.length > pile) mixed++;
    assert.ok(t.st.deck.length >= 3);
    assert.equal(t.st.deck.length + t.st.discard.length + t.st.motor + t.st.estufa, 17);
  }
  assert.ok(mixed > 0, 'embaralhou de novo pelo menos uma vez');
});

test('toque atrasado ou repetido não vale por dois', () => {
  const t = start(7);
  const step = t.st.step;
  t.act('ana', 'propose', { who: 'bruno' });
  assert.throws(() => t.act('carla', 'propose', { who: 'davi', step }), /já passou/);
  t.voteAll();
  const s2 = t.st.step;
  t.act('ana', 'drop', { i: 0 });
  assert.throws(() => t.act('ana', 'drop', { i: 0, step: s2 }), /já passou/);
});

test('encerrar, em qualquer fase, só quem organiza, sem vencedor, e dá para jogar de novo', () => {
  const at = {
    command: (t) => t,
    vote: (t) => t.act('bruno', 'propose', { who: 'carla' }),
    orders: (t) => t.elect('bruno', 'carla'),
    choice: (t) => { t.elect('bruno', 'carla'); t.act('bruno', 'drop', { i: 0 }); },
  };
  for (const [phase, go] of Object.entries(at)) {
    const t = start(7);
    go(t);
    assert.equal(t.st.phase, phase);
    assert.throws(() => t.act('bruno', 'finish'), /organiza/);
    t.act('ana', 'finish');
    assert.deepEqual([t.st.phase, t.st.won, t.st.why], ['end', null, 'stopped']);
    t.act('ana', 'start');
    assert.deepEqual([t.st.phase, t.st.motor, t.st.estufa, t.st.deck.length], ['command', 0, 0, 17]);
  }
  const b = hotButton();
  b.act(b.st.engineer, 'press');
  b.act('ana', 'finish');
  assert.equal(b.st.why, 'stopped');
  const t = start(6);
  t.act('ana', 'finish');
  t.act('ana', 'lobby');
  assert.equal(t.st.phase, 'lobby');
  assert.deepEqual(t.st.roles, {});
});

test('quem some não trava: a votação abre sem a pessoa, e a rodada volta se era a vez dela', () => {
  const t = start(6);
  t.act('ana', 'propose', { who: 'bruno' });
  for (const id of ['ana', 'bruno', 'carla', 'davi']) t.act(id, 'vote', { yes: true });
  assert.throws(() => t.act('ana', 'open'), /acordada/);
  t.act('ana', '$away', { player: 'edu' });
  t.act('ana', '$away', { player: 'fabi' });
  assert.throws(() => t.act('bruno', 'open'), /organiza/);
  t.act('ana', 'open');
  assert.equal(t.st.phase, 'orders');
  assert.equal(Object.keys(t.st.last.votes).length, 4);
  assert.throws(() => t.act('ana', 'skip'), /ainda está/);
  t.act('ana', 'drop', { i: 0 });
  t.act('ana', '$away', { player: 'bruno' });
  t.act('ana', 'skip');
  assert.equal(t.st.phase, 'command');
  assert.equal(t.st.revolt, 0);
  assert.equal(t.st.deck.length + t.st.discard.length, 17);
  t.act('bruno', '$back');
  assert.ok(t.view('bruno').aboard);
});

test('quem sai da sala em cada fase: a partida segue, ou para se era o Basilisco', () => {
  const phases = {
    command: (t) => t,
    vote: (t, a, b) => t.act(a, 'propose', { who: b }),
    orders: (t, a, b) => t.elect(a, b),
    choice: (t, a, b) => { t.elect(a, b); t.act(a, 'drop', { i: 0 }); },
  };
  for (const [phase, go] of Object.entries(phases)) for (const which of ['captain', 'engineer', 'other', 'chief']) {
    const t = start(8, phase + which);
    const l = t.ids.filter((id) => id !== t.chief);
    go(t, l[0], l[1]);
    const id = { captain: l[0], engineer: l[1], other: l[4], chief: t.chief }[which];
    t.act(id, '$leave', { player: id });
    if (which === 'chief') { assert.deepEqual([t.st.phase, t.st.won, t.st.why], ['end', null, 'left']); continue; }
    assert.ok(!t.st.alive[id]);
    if (phase === 'command' || which !== 'other') assert.equal(t.st.phase, 'command', `${phase} ${which}`);
    assert.equal(t.st.deck.length + t.st.discard.length + t.st.hand.length, 17);
  }
  // o último que faltava votar saiu: abre na hora
  const t = start(7, 'ult');
  const l = t.ids.filter((id) => id !== t.chief);
  t.act(l[0], 'propose', { who: l[1] });
  for (const id of t.ids) if (id !== l[5]) t.act(id, 'vote', { yes: true });
  t.act(l[5], '$leave', { player: l[5] });
  assert.equal(t.st.phase, 'orders');
});

test('se o Engenheiro sai com as ordens ainda no Capitão, a rodada volta na hora', () => {
  const t = start(8, 'eng');
  const l = t.ids.filter((id) => id !== t.chief);
  t.elect(l[0], l[1]);
  t.act(l[1], '$leave', { player: l[1] });
  assert.equal(t.st.phase, 'command');
});

test('quem chega no meio assiste, sem papel, e entra na próxima', () => {
  const t = start(6);
  t.act('zeca', '$join', { name: 'Zeca' });
  const v = t.view('zeca');
  assert.deepEqual([v.playing, v.aboard, v.role, v.hand], [false, false, null, null]);
  assert.throws(() => t.act('zeca', 'propose', { who: 'ana' }), /nave/);
  t.act('ana', 'finish');
  t.act('ana', 'start');
  assert.ok(t.view('zeca').role);
});

test('mandar alguém pro espaço com três na nave acaba a partida: com dois não se joga', () => {
  let achou = 0;
  for (let k = 0; k < 60 && !achou; k++) {
    const t = start(5, `dois${k}`);
    for (let r = 0; r < 12 && t.st.phase === 'command'; r++) {
      const cap = t.alive()[r % t.alive().length];
      const eng = t.can(cap).find((id) => id !== t.chief);
      if (eng) t.round(cap, eng, R.ESTUFA);
      if (t.st.phase === 'power' && t.st.power !== 'eject') usePower(t);
    }
    if (t.st.phase !== 'power') continue;
    const outros = t.alive().filter((id) => id !== t.chief && id !== t.st.captain);
    const alvo = outros.pop();
    while (t.alive().length > 3) { const id = outros.pop(); t.act(id, '$leave', { player: id }); }
    assert.equal(t.st.phase, 'power');
    t.act(t.st.captain, 'eject', { who: alvo });
    assert.deepEqual([t.st.phase, t.st.won, t.st.why], ['end', null, 'left']);
    achou++;
  }
  assert.ok(achou);
});
