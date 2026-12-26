// Reptiliano Secreto — regras. Papéis secretos numa nave: a Tripulação quer chegar em casa, os Reptilianos querem esquentar a nave.
//
// A cada rodada, quem está com o quepe (o Capitão) chama alguém para Engenheiro, e a mesa inteira vota ao mesmo tempo. Se a dupla
// passar, o Capitão pega três ordens da pilha, joga uma fora e entrega duas; o Engenheiro joga outra fora e liga a que sobrou: Motor
// ou Estufa. Cinco Motores, ou o Basilisco mandado pro espaço, e a Tripulação vence. Seis Estufas, ou o Basilisco eleito Engenheiro
// com três Estufas ligadas, e os Reptilianos vencem.
//
// É uma versão do Secret Hitler; o README diz de quem ele é, a licença e o que mudou aqui.
//
// A partida é um log de eventos que todos os celulares têm (biblioteca salas.js) e aplicam na mesma ordem. Os sorteios usam
// ctx.random. O segredo se esconde em `viewFor`, o único lugar que decide o que cada celular pode mostrar.
//
// Fases: lobby → command (o quepe escolhe) → vote → orders (Capitão) → choice (Engenheiro) → [button] → [power] → command … → end.
(function (root) {
  'use strict';

  const RULES = 1; // suba quando os mesmos eventos passarem a dar outro resultado
  const MIN_PLAYERS = 5;
  const MAX_PLAYERS = 10;
  const LIVE = ['command', 'vote', 'orders', 'choice', 'button', 'power'];

  const MOTOR = 'motor';
  const ESTUFA = 'estufa';
  const DECK = { motor: 6, estufa: 11 };
  const TO_WIN = { motor: 5, estufa: 6 };
  const HOT = 3; // Estufas para o Basilisco poder vencer como Engenheiro
  const BUTTON = 5; // Estufas para o botão vermelho valer
  const REVOLT = 3; // tentativas seguidas sem ordem até o Motim

  /** Quantos Reptilianos, fora o Basilisco. */
  const REPTILES = { 5: 1, 6: 1, 7: 2, 8: 2, 9: 3, 10: 3 };

  /** O poder da 1ª à 5ª Estufa, pelo tamanho da mesa no começo da partida. */
  const POWERS = {
    small: [null, null, 'radar', 'eject', 'eject'],
    medium: [null, 'exam', 'pass', 'eject', 'eject'],
    large: ['exam', 'exam', 'pass', 'eject', 'eject'],
  };
  const powersFor = (total) => POWERS[total <= 6 ? 'small' : total <= 8 ? 'medium' : 'large'];

  class GameError extends Error {}
  const fail = (msg) => {
    throw new GameError(msg);
  };

  const isReptile = (role) => role === 'reptile' || role === 'chief';
  const aliveIds = (st) => Object.keys(st.alive).filter((id) => st.alive[id]);

  function emptyMatch() {
    return {
      phase: 'lobby',
      step: 0,
      match: 0, // qual partida desta sala
      total: 0, // quantas pessoas começaram
      roles: {}, // id -> 'crew' | 'reptile' | 'chief'
      alive: {}, // id -> continua na nave?
      deck: [],
      discard: [],
      hand: [],
      motor: 0,
      estufa: 0,
      revolt: 0,
      captain: null,
      engineer: null,
      elected: null, // a última dupla eleita, [capitão, engenheiro]: não pode ser Engenheiro
      votes: {},
      last: null, // a última votação aberta: { step, captain, engineer, votes, passed }
      cleared: [], // eleitos Engenheiro com a nave quente, e a viagem continuou: não são o Basilisco
      refused: false, // o Capitão já disse não ao botão vermelho nesta rodada
      power: null,
      holder: null, // quem ganhou o quepe na troca de comando
      exams: [], // { by, who }
      radar: null, // { by, cards }
      scene: null, // o que a tela da mesa encena: { n, kind, by, who }
      scenes: 0,
      history: [], // o que passou por cada mão, para contar no fim
      won: null, // 'crew' | 'reptiles' | null
      why: null, // 'motor' | 'estufa' | 'elected' | 'ejected' | 'stopped' | 'left'
    };
  }

  /** Quem não pode ser Engenheiro agora, além de quem está com o quepe. */
  function barred(st) {
    if (!st.elected) return [];
    return aliveIds(st).length <= 5 ? [st.elected[1]] : st.elected;
  }

  function definition() {
    function next(st, phase) {
      st.phase = phase;
      st.step += 1;
    }

    function end(st, won, why) {
      st.won = won;
      st.why = why;
      st.power = null;
      st.holder = null;
      next(st, 'end');
    }

    function scene(st, kind, by, who) {
      st.scenes += 1;
      st.scene = { n: st.scenes, kind, by, who: who || null };
    }

    /** Volta a escolher uma dupla. O quepe anda na mesa: o jogo não sabe quem está sentado ao lado de quem. */
    function toCommand(st) {
      st.captain = null;
      st.engineer = null;
      st.hand = [];
      st.votes = {};
      st.refused = false;
      st.power = null;
      next(st, 'command');
    }

    /** Com menos de três ordens, o lixo volta para a pilha e tudo é embaralhado. */
    function refill(st, ctx) {
      if (st.deck.length >= 3) return;
      st.deck = ctx.shuffle([...st.deck, ...st.discard]);
      st.discard = [];
    }

    /** Liga uma ordem. Devolve true se a partida acabou. */
    function enact(st, order) {
      st[order] += 1;
      st.revolt = 0;
      if (st[order] < TO_WIN[order]) return false;
      end(st, order === MOTOR ? 'crew' : 'reptiles', order);
      return true;
    }

    /** Mais uma tentativa sem ordem. Na terceira, o Motim: vale a ordem de cima, sem poder, e os limites caem. */
    function stumble(st, ctx) {
      st.revolt += 1;
      if (st.revolt < REVOLT) return toCommand(st);
      const order = st.deck.shift();
      st.history.push({ revolt: true, order });
      st.elected = null;
      st.radar = null;
      if (enact(st, order)) return undefined;
      refill(st, ctx);
      return toCommand(st);
    }

    function openVotes(st, ctx) {
      const cast = Object.keys(st.votes).filter((id) => st.alive[id]);
      const yes = cast.filter((id) => st.votes[id]).length;
      const passed = yes * 2 > cast.length;
      const { captain, engineer } = st;
      st.last = { step: st.step, captain, engineer, passed, votes: Object.fromEntries(cast.map((id) => [id, st.votes[id]])) };
      st.holder = null;
      st.scene = null;
      if (!passed) {
        st.history.push({ captain, engineer, passed: false });
        return stumble(st, ctx);
      }
      st.elected = [captain, engineer];
      if (st.estufa >= HOT) {
        if (st.roles[engineer] === 'chief') {
          st.history.push({ captain, engineer, passed: true });
          return end(st, 'reptiles', 'elected');
        }
        if (!st.cleared.includes(engineer)) st.cleared.push(engineer);
      }
      st.radar = null;
      st.hand = st.deck.splice(0, 3);
      st.history.push({ captain, engineer, passed: true, drawn: [...st.hand] });
      return next(st, 'orders');
    }

    /** Todo mundo que está na nave votou? Então os votos abrem juntos. */
    function maybeOpen(st, ctx) {
      if (st.phase === 'vote' && aliveIds(st).every((id) => id in st.votes)) openVotes(st, ctx);
    }

    function gone(st, id, ctx) {
      if (!LIVE.includes(st.phase) || !st.alive[id]) return;
      st.alive[id] = false;
      delete st.votes[id];
      if (st.holder === id) st.holder = null;
      // sem o Basilisco, ou com gente de menos, não há mais partida: ninguém vence por causa disso
      if (st.roles[id] === 'chief' || aliveIds(st).length < 3) return end(st, null, 'left');
      const lost = st.phase === 'power' ? st.captain === id : [st.captain, st.engineer].includes(id);
      if (lost) {
        st.discard.push(...st.hand);
        refill(st, ctx);
        return toCommand(st);
      }
      return maybeOpen(st, ctx);
    }

    return {
      id: 'reptiliano-secreto',
      version: RULES,
      maxPlayers: MAX_PLAYERS,

      setup: emptyMatch,

      apply(st, ev, ctx) {
        if (ev.type === '$leave') return gone(st, ev.data.player, ctx);
        if (ev.type.startsWith('$')) return undefined; // quem chega no meio assiste; quem some continua com o papel

        const d = ev.data || {};
        const me = ev.by;
        if (d.step !== st.step) fail('Essa fase já passou.');
        const host = () => {
          const p = ctx.roster.host();
          if (!p || p.id !== me) fail('Só quem organiza a sala faz isso.');
        };
        const inPhase = (...phases) => {
          if (!phases.includes(st.phase)) fail('Agora não.');
        };
        const aboard = (id = me) => {
          if (!st.alive[id]) fail(id === me ? 'Você não está na nave.' : 'Essa pessoa não está na nave.');
        };
        const only = (id, who) => {
          if (me !== id) fail(`Só ${who} faz isso.`);
        };
        const pick = () => {
          const i = d.i;
          if (!Number.isInteger(i) || i < 0 || i >= st.hand.length) fail('Escolha uma ordem.');
          return i;
        };
        const now = st.history[st.history.length - 1];

        switch (ev.type) {
          case 'start': {
            host();
            inPhase('lobby', 'end');
            const ids = ctx.roster.present().map((p) => p.id);
            if (ids.length < MIN_PLAYERS) fail(`Precisa de pelo menos ${MIN_PLAYERS} pessoas.`);
            if (ids.length > MAX_PLAYERS) fail(`Cabem até ${MAX_PLAYERS} pessoas.`);
            const step = st.step;
            const cards = ['chief', ...Array(REPTILES[ids.length]).fill('reptile')];
            while (cards.length < ids.length) cards.push('crew');
            const dealt = ctx.shuffle(cards);
            Object.assign(st, emptyMatch(), { step, match: st.match + 1, total: ids.length });
            ids.forEach((id, i) => {
              st.roles[id] = dealt[i];
              st.alive[id] = true;
            });
            st.deck = ctx.shuffle([...Array(DECK.motor).fill(MOTOR), ...Array(DECK.estufa).fill(ESTUFA)]);
            return next(st, 'command');
          }
          case 'lobby':
            host();
            inPhase('end');
            Object.assign(st, emptyMatch(), { step: st.step, match: st.match });
            return next(st, 'lobby');
          case 'finish':
            host();
            inPhase(...LIVE);
            return end(st, null, 'stopped');

          case 'propose': {
            inPhase('command');
            aboard();
            const held = st.holder && ctx.roster.get(st.holder);
            if (held && me !== st.holder && !held.away) fail(`O quepe está com ${held.name}.`);
            aboard(d.who);
            if (d.who === me) fail('Chame outra pessoa.');
            if (barred(st).includes(d.who)) fail('Essa pessoa estava na última dupla eleita.');
            st.captain = me;
            st.engineer = d.who;
            st.votes = {};
            st.scene = null;
            return next(st, 'vote');
          }
          case 'withdraw': // chamou a pessoa errada, ou a mesa convenceu: a dupla volta sem contar para o Motim
            inPhase('vote');
            only(st.captain, 'quem está com o quepe');
            st.votes = {};
            st.captain = null;
            st.engineer = null;
            return next(st, 'command');
          case 'vote':
            inPhase('vote');
            aboard();
            if (d.yes === null) delete st.votes[me];
            else st.votes[me] = d.yes === true;
            return maybeOpen(st, ctx);
          case 'open': { // alguém travou: abre com os votos que há
            inPhase('vote');
            host();
            if (!Object.keys(st.votes).length) fail('Ninguém votou ainda.');
            const awake = aliveIds(st).filter((id) => !(id in st.votes) && !(ctx.roster.get(id) || {}).away);
            if (awake.length) fail('Ainda tem gente acordada para votar.');
            return openVotes(st, ctx);
          }

          case 'drop': { // o Capitão joga uma das três fora
            inPhase('orders');
            only(st.captain, 'quem é o Capitão');
            const [out] = st.hand.splice(pick(), 1);
            st.discard.push(out);
            now.captainDropped = out;
            return next(st, 'choice');
          }
          case 'enact': { // o Engenheiro liga uma das duas
            inPhase('choice');
            only(st.engineer, 'quem é o Engenheiro');
            const [order] = st.hand.splice(pick(), 1);
            st.discard.push(...st.hand);
            st.hand = [];
            now.order = order;
            if (enact(st, order)) return undefined;
            refill(st, ctx);
            const power = order === ESTUFA ? powersFor(st.total)[st.estufa - 1] : null;
            if (!power) return toCommand(st);
            const { captain, engineer } = st;
            toCommand(st);
            Object.assign(st, { captain, engineer, power, phase: 'power' });
            return undefined;
          }
          case 'press': // o Engenheiro quer apertar o botão vermelho
            inPhase('choice');
            only(st.engineer, 'quem é o Engenheiro');
            if (st.estufa < BUTTON) fail(`O botão vermelho só vale depois da ${BUTTON}ª Estufa.`);
            if (st.refused) fail('O Capitão já disse que não.');
            return next(st, 'button');
          case 'answer': {
            inPhase('button');
            only(st.captain, 'quem é o Capitão');
            if (d.yes !== true) {
              st.refused = true;
              return next(st, 'choice');
            }
            st.discard.push(...st.hand);
            st.hand = [];
            now.button = true;
            scene(st, 'button', st.captain, st.engineer);
            refill(st, ctx);
            return stumble(st, ctx);
          }

          case 'exam': case 'pass': case 'eject': case 'radar': {
            inPhase('power');
            if (st.power !== ev.type) fail('Agora não.');
            only(st.captain, 'quem é o Capitão');
            now.power = ev.type;
            if (ev.type === 'radar') {
              scene(st, 'radar', me);
              st.radar = { by: me, cards: st.deck.slice(0, 3) };
              return toCommand(st);
            }
            aboard(d.who);
            if (d.who === me) fail('Escolha outra pessoa.');
            if (ev.type === 'exam' && st.exams.some((x) => x.who === d.who)) fail('Essa pessoa já fez o exame.');
            now.target = d.who;
            scene(st, ev.type, me, d.who);
            if (ev.type === 'exam') st.exams.push({ by: me, who: d.who });
            if (ev.type === 'pass') st.holder = d.who;
            if (ev.type === 'eject') {
              st.alive[d.who] = false;
              if (st.roles[d.who] === 'chief') return end(st, 'crew', 'ejected');
              if (aliveIds(st).length < 3) return end(st, null, 'left');
              if (st.holder === d.who) st.holder = null;
            }
            return toCommand(st);
          }
          case 'skip': { // quem tinha que decidir sumiu: a rodada volta sem ordem e sem contar para o Motim
            inPhase('orders', 'choice', 'button', 'power');
            host();
            const who = ctx.roster.get(st.phase === 'choice' ? st.engineer : st.captain);
            if (who && !who.away) fail(`${who.name} ainda está aqui.`);
            st.discard.push(...st.hand);
            refill(st, ctx);
            return toCommand(st);
          }
          default:
            return fail('Ação desconhecida.');
        }
      },
    };
  }

  /** Quem esta pessoa conhece no começo: os Reptilianos se conhecem; o Basilisco só com cinco ou seis na mesa. */
  function knows(st, me) {
    const role = st.roles[me];
    if (role !== 'reptile' && !(role === 'chief' && st.total <= 6)) return [];
    return Object.keys(st.roles).filter((id) => id !== me && isReptile(st.roles[id])).map((id) => ({ id, role: st.roles[id] }));
  }

  /** Vence o lado inteiro, também quem foi pro espaço. Encerrada antes, a partida não conta. */
  function results(st) {
    if (st.phase !== 'end' || !st.won) return null;
    return { by: Object.fromEntries(Object.keys(st.roles).map((id) => [id, isReptile(st.roles[id]) === (st.won === 'reptiles') ? 'won' : 'lost'])) };
  }

  /** O que este celular pode mostrar. A tela do meio da mesa entra aqui com `me` vazio, e só recebe o que a mesa toda já sabe. */
  function viewFor(st, me, roster, isOnline) {
    const host = roster.host();
    const over = st.phase === 'end';
    const role = st.roles[me] || null;
    const inHand = (st.phase === 'orders' && me === st.captain) || ((st.phase === 'choice' || st.phase === 'button') && me === st.engineer);
    const inGame = new Set(Object.keys(st.roles));
    const list = roster.active().map((p) => ({ id: p.id, name: p.name, away: p.away, online: isOnline(p.id) }));
    for (const id of inGame) if (!list.some((p) => p.id === id)) list.push({ id, name: (roster.get(id) || { name: 'Alguém' }).name, away: true, online: false, left: true });
    return {
      me,
      hostId: host ? host.id : null,
      phase: st.phase,
      step: st.step,
      match: st.match,
      order: Object.keys(st.roles),
      total: st.total,
      minPlayers: MIN_PLAYERS,
      maxPlayers: MAX_PLAYERS,
      motor: st.motor,
      estufa: st.estufa,
      revolt: st.revolt,
      pile: st.deck.length,
      captain: st.captain,
      engineer: st.engineer,
      last: st.last,
      barred: barred(st),
      cleared: st.cleared,
      holder: st.holder,
      power: st.power,
      refused: st.refused,
      buttonOn: st.estufa >= BUTTON,
      examined: st.exams.map((x) => x.who),
      scene: st.scene,
      won: st.won,
      why: st.why,
      revolted: st.history.length > 0 && !!st.history[st.history.length - 1].revolt,
      aboard: !!st.alive[me],
      playing: inGame.has(me),
      role,
      allies: role ? knows(st, me) : [],
      hand: inHand ? st.hand : null,
      myVote: me in st.votes ? st.votes[me] : null,
      exams: st.exams.filter((x) => x.by === me).map((x) => ({ who: x.who, cold: isReptile(st.roles[x.who]) })),
      radar: st.radar && st.radar.by === me && ['command', 'vote'].includes(st.phase) ? st.radar.cards : null,
      history: over ? st.history : null,
      players: list.map((p) => ({
        ...p,
        playing: inGame.has(p.id),
        aboard: !!st.alive[p.id],
        voted: st.phase === 'vote' ? p.id in st.votes : false,
        role: over ? st.roles[p.id] || null : null,
      })),
    };
  }

  const api = { definition, results, viewFor, powersFor, barred, GameError, MIN_PLAYERS, MAX_PLAYERS, LIVE, REPTILES, TO_WIN, DECK, HOT, BUTTON, REVOLT, MOTOR, ESTUFA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ReptilianoSecreto = api;
})(typeof window !== 'undefined' ? window : globalThis);
