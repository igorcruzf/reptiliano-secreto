// A fila da nave: conta tudo, na ordem, sem adiantar nem entregar nada.
const test = require('node:test');
const assert = require('node:assert/strict');
const { table, playOut, dice } = require('./mesa.js');
const T = require('../tela.js');

const view = (t) => { const v = t.view(''); v.avatars = Object.fromEntries(v.players.map((p) => [p.id, {}])); v.suits = Object.fromEntries(v.players.map((p) => [p.id, 'azul'])); return v; };

for (const n of [5, 8, 10]) {
  test(`${n} pessoas: a nave termina sempre como a partida está, e nenhum estado leva segredo`, () => {
    const kinds = new Set();
    for (let k = 0; k < 14; k++) {
      const t = table(n, `tl${n}x${k}`);
      t.act('ana', 'start');
      let was = view(t);
      let shown = T.cenas(null, was).at(-1).estado;
      playOut(t, dice(n * 31 + k), () => {
        const now = view(t);
        const fila = T.cenas(was, now);
        assert.deepEqual(fila.at(-1).estado, T.retrato(now));
        for (const { estado: e } of fila) {
          assert.ok(e.motores >= shown.motores && e.estufas >= shown.estufas, 'nunca volta');
          assert.equal(e.pessoas.length, n);
          if (e.cena) kinds.add(e.cena.tipo);
          if (e.fase !== 'fim') assert.ok(e.pessoas.every((p) => !p.papel) && !/tripulante|lider|"reptiliano"/.test(JSON.stringify(e)), 'papel antes do fim');
          if (e.fase === 'votacao') assert.ok(e.pessoas.every((p) => p.voto === null), 'voto antes da hora');
          if (e.fase === 'revelado') assert.deepEqual([e.motores, e.estufas, e.motim], [was.motor, was.estufa, was.revolt], 'os votos abrem antes do resto');
          shown = e;
        }
        if (now.phase === 'end') { assert.equal(fila.at(-1).estado.fase, 'fim'); assert.ok(fila.at(-1).estado.pessoas.every((p) => p.papel)); }
        was = now;
      });
    }
    assert.ok(kinds.has('espaco') && kinds.has(n === 5 ? 'radar' : 'exame'), [...kinds].join());
  });
}

test('cada voto só muda um retrato; o último abre a cena dos votos', () => {
  const t = table(5, 'v');
  t.act('ana', 'start');
  t.act('ana', 'propose', { who: 'bruno' });
  let was = view(t);
  for (const id of t.ids.slice(0, 4)) { t.act(id, 'vote', { yes: true }); const now = view(t); assert.equal(T.cenas(was, now).length, 1); was = now; }
  t.act('edu', 'vote', { yes: false });
  assert.deepEqual(T.cenas(was, view(t)).map((x) => x.estado.fase), ['revelado', 'capitao', 'capitao']);
});

test('depois da troca de comando, a cena dos votos sabe que o quepe era emprestado', () => {
  const t = table(8, 'emprestado');
  t.act('ana', 'start');
  t.act('ana', 'propose', { who: t.can('ana')[0] });
  let was;
  for (const id of t.alive()) { was = view(t); t.act(id, 'vote', { yes: false }); }
  for (const [holder, deve] of [[null, false], ['ana', true]]) assert.equal(T.cenas({ ...was, holder }, view(t))[0].estado.emprestado, deve);
});
