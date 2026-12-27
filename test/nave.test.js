// A nave em movimento, sem navegador: o desenho é de mentira, e o andar de cada um é o de verdade.
const test = require('node:test');
const assert = require('node:assert/strict');
const { table, playOut, dice } = require('./mesa.js');
const T = require('../tela.js');
const Nave = require('../nave.js');

const nada = () => new Proxy({ canvas: {}, measureText: () => ({ width: 40 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), createPattern: () => ({}) }, { get: (o, k) => (k in o ? o[k] : () => undefined), set: () => true });
const view = (t) => { const v = t.view(''); v.avatars = Object.fromEntries(v.players.map((p) => [p.id, {}])); v.suits = Object.fromEntries(v.players.map((p) => [p.id, 'azul'])); return v; };

/** Joga uma partida ao acaso na nave, com esperas ao acaso entre uma jogada e outra. `olha(gente, estado, t)` a cada quadro. */
async function assiste(n, semente, olha) {
  const sorte = dice(semente * 77 + n), c = nada();
  const nave = Nave.criar({ tela: () => ({ getContext: nada }), imagem: async () => ({}), sorte });
  await nave.preparar(1);
  let t = 0, atual = null;
  const anda = (ms) => { for (const fim = t + ms; t < fim;) { t += 50; nave.quadro(c, 1280, 720, t); olha(nave._gente, atual, t); } };
  const mostra = ({ estado, ms, quieta }) => { atual = estado; nave.mudar(estado, t); anda(Math.max(ms, 50)); for (let k = 0; quieta && nave.ocupada() && k < 900; k++) anda(50); };
  const m = table(n, `nv${semente}`);
  m.act('ana', 'start');
  let was = view(m);
  mostra(T.cenas(null, was)[0]);
  anda(1500 + sorte() * 6000);
  playOut(m, dice(semente), () => {
    const now = view(m);
    for (const cena of T.cenas(was, now)) mostra(cena);
    anda(now.phase === 'command' ? 500 + sorte() * 7000 : 100 + sorte() * 700); // é passeando que alguém entra no tubo
    was = now;
  });
  anda(6000);
}

for (const n of [5, 7, 10]) {
  test(`${n} pessoas: ninguém fica parado no tubo, em nenhuma cena`, async () => {
    const presos = {};
    let subidas = 0;
    for (let s = 1; s <= 3; s++) {
      await assiste(n, s, (gente, e) => gente.forEach((b) => {
        if (b.fora) return;
        const passo = b.fila[0];
        if (passo && passo.a === 'tubo') { subidas++; return; }
        if (b.tubo || b.y) presos[e.cena ? e.cena.tipo : e.fase] = (presos[e.cena ? e.cena.tipo : e.fase] || 0) + 1;
      }));
    }
    assert.ok(subidas > 100, 'alguém usou o tubo');
    assert.deepEqual(presos, {});
  });
}
