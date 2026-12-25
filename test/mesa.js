// Uma mesa de mentira: cada ação entra no log e as regras respondem como na sala de verdade.
const Salas = require('../vendor/salas.js');
const R = require('../game.js');

const GAME = R.definition();
const NAMES = ['Ana', 'Bruno', 'Carla', 'Davi', 'Edu', 'Fabi', 'Gabi', 'Hugo', 'Iara', 'Joca'];

function table(n, seed = '') {
  const names = NAMES.slice(0, n);
  const events = [];
  let ts = 0;
  let seq = 0;
  const push = (type, by, data) => {
    const ev = { id: `ev${seed}${String(++seq).padStart(5, '0')}`, ts: ++ts, by, type, data };
    const d = Salas.derive(GAME, [...events, ev]);
    if (d.rejected.has(ev.id)) throw new Error(d.rejected.get(ev.id));
    events.push(ev);
    t.d = d;
    return d;
  };
  const ids = names.map((x) => x.toLowerCase());
  const t = {
    ids,
    d: null,
    events,
    act: (by, type, data = {}) => push(type, by, type.startsWith('$') ? data : { step: t.st.step, ...data }),
    get st() { return t.d.state; },
    view: (id) => R.viewFor(t.st, id, t.d.roster, () => true),
    alive: () => t.ids.filter((id) => t.st.alive[id]),
    who: (role) => t.ids.filter((id) => t.st.roles[id] === role),
    get chief() { return t.who('chief')[0]; },
    /** Quem pode ser Engenheiro com este Capitão. */
    can: (cap) => t.alive().filter((id) => id !== cap && !R.barred(t.st).includes(id)),
    /** Vota todo mundo: `yes` diz quantos Positivos. */
    voteAll(yes = 99) { let k = 0; for (const id of t.alive()) if (t.st.phase === 'vote') t.act(id, 'vote', { yes: k++ < yes }); },
    /** Uma dupla eleita, até as três ordens na mão do Capitão. */
    elect(cap, eng) { t.act(cap, 'propose', { who: eng }); t.voteAll(); },
    /** Põe estas ordens no alto da pilha. É atalho de teste: mexe no estado, não no log. */
    round(cap, eng, order) {
      t.elect(cap, eng);
      if (t.st.phase !== 'orders') return false;
      // o Capitão joga fora o que não quer, se puder; o Engenheiro idem
      const other = order === R.MOTOR ? R.ESTUFA : R.MOTOR;
      const out = (h) => { const i = h.indexOf(other); return i < 0 ? 0 : i; };
      t.act(cap, 'drop', { i: out(t.st.hand) });
      const i = t.st.hand.indexOf(order);
      t.act(eng, 'enact', { i: i < 0 ? 0 : i });
      return true;
    },
  };
  push('$create', ids[0], {});
  ids.forEach((id, i) => push('$join', id, { name: names[i] }));
  return t;
}

/** Um dado que dá sempre a mesma sequência. */
const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Usa o poder da vez, em alguém que sirva. */
function usePower(t, pick) {
  const { captain, power, exams } = t.st;
  if (power === 'radar') return t.act(captain, 'radar');
  const l = t.alive().filter((id) => id !== captain && !(power === 'exam' && exams.some((x) => x.who === id)));
  return t.act(captain, power, { who: pick ? pick(l) : l[0] });
}

/** Joga ao acaso até acabar. `watch(t)` é chamado depois de cada ação. */
function playOut(t, rnd, watch = () => {}) {
  const any = (l) => l[Math.floor(rnd() * l.length)];
  for (let k = 0; k < 2000 && t.st.phase !== 'end'; k++) {
    const { phase, captain, engineer, holder } = t.st;
    if (phase === 'command') { const cap = holder || any(t.alive()); t.act(cap, 'propose', { who: any(t.can(cap)) }); }
    else if (phase === 'vote') t.act(any(t.alive().filter((id) => !(id in t.st.votes))), 'vote', { yes: rnd() < .62 });
    else if (phase === 'orders') t.act(captain, 'drop', { i: Math.floor(rnd() * 3) });
    else if (phase === 'choice') { if (t.st.estufa >= R.BUTTON && !t.st.refused && rnd() < .5) t.act(engineer, 'press'); else t.act(engineer, 'enact', { i: Math.floor(rnd() * 2) }); }
    else if (phase === 'button') t.act(captain, 'answer', { yes: rnd() < .6 });
    else if (phase === 'power') usePower(t, any);
    watch(t);
  }
  return t;
}

module.exports = { table, playOut, usePower, dice, GAME, R, NAMES };
