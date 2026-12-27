// Reptiliano Secreto — telas. A sala, os toques, o redesenho e a arrumação da partida vêm da Igoteca (/base.js); as regras, do
// game.js; a nave da mesa, do tela.js; e as peças do celular (o zíper, os votos, as ordens, a turma), do celular.js.
(() => {
  'use strict';

  const R = ReptilianoSecreto;
  const N = NOMES;
  const D = Desenho;
  const C = Celular;
  const { nome: nameIn, lista, PODER } = Tela;
  const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** O que é só deste celular. Volta ao começo quando a sala fecha. */
  const own = () => ({
    sheet: false, // a folha do zíper está aberta
    seen: null, // em que partida a pessoa já abriu a folha
    quepe: false, // está escolhendo o Engenheiro
    who: null, // quem está marcado
    sel: -1, // a ordem marcada
    ship: null, // no palco: a nave (true) ou a turma (false). Null: a turma, se há tela na mesa
    exams: 0, // resultados de exame que a pessoa já guardou
    radar: null, // o radar que ela já guardou
    was: null, // a visão de antes
    hold: null, // a mesa está olhando a nave: o celular espera { votes, until }
  });

  const base = Base.game({
    game: R.definition(),
    title: N.jogo,
    live: R.LIVE,
    view: (cur, online) => R.viewFor(cur.state, cur.me, cur.roster, online),
    results: R.results,
    own,
    avatar: true,
    home: homeView,
    screen: gameView,
    table: tableView,
    guide: () => Guia.guide(R),
    onScreen: paced,
    key: (st) => `${st.phase}:${st.step}:${st.held || ''}`,
    end: { ask: 'Encerrar a partida agora? Ninguém vence, e todo mundo vê os papéis.' },
    leave: (st) => (st.aboard && R.LIVE.includes(st.phase) ? 'Você não volta para esta partida. Se quem sair for o Basilisco, ela acaba.' : ''),
    notice,
    needsMe,
    need: { title: 'É com você', buzz: 35 },
    before,
    after,
    holding: () => !!drag,
    closed: () => { ship.fecha(); clearTimeout(wake); },
    action: (a, el, st) => (actions[a] ? actions[a](el, st) : act(a)),
    anytime: ['sheet', 'sheetClose', 'ship'],
  });
  const { S, h, plural, ask, toast, act, rest, render, isHost, trocaBtn, resumeBox, homeForm, avatarBox, inviteUrl, tableUrl, tableButton, qr, start } = base;

  const ship = Tela.abre({ Nave, calmo: CALMO, mao: !S.table });
  let piece = {}; // o que desenhar em cada lugar da tela: { palco: (w, h) => { svg, k } }
  let drag = null; // o que o dedo está levando
  let wake = 0;

  // ---------------------------------------------------------------- quem é quem

  const semente = (id) => { let x = 7; for (const ch of String(id)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
  /** Todo mundo com avatar e com um traje só seu, na mesma conta em todos os celulares. */
  function dress(st) {
    if (st.suits) return st;
    const own = st.avatars || {};
    st.avatars = Object.fromEntries(st.players.map((p) => [p.id, own[p.id] || D.AV.completa(D.AV.sorteia(D.rng(semente(p.id))))]));
    const l = st.order.length ? [...st.order, ...st.players.map((p) => p.id).filter((id) => !st.order.includes(id))] : st.players.map((p) => p.id);
    st.suits = D.trajes(l.map((id) => ({ id, avatar: st.avatars[id] || {} })));
    return st;
  }
  const byId = (st, id) => st.players.find((p) => p.id === id) || { id, name: 'Alguém' };
  const nameOf = (st, id) => h(nameIn(st, id));
  /** Uma pessoa, do jeito que as peças do celular esperam. */
  const who = (st, id, more = {}) => ({ id, nome: nameIn(st, id), avatar: st.avatars[id], traje: st.suits[id], ...more });
  const face = (st, id) => `<svg class="cara" viewBox="-30 -46 60 78" aria-hidden="true">${C.rosto(`l${h(id)}`.replace(/[^\w-]/g, ''), who(st, id), 0, 0, 27)}</svg>`;

  // ---------------------------------------------------------------- o ritmo: a mesa vê primeiro

  /** Quanto tempo a nave leva para contar como a partida acabou, e depois para tirar os disfarces, um por um. */
  const LONG = { motor: 7300, estufa: 9000, ejected: 12500, elected: 200 };
  /** E o que ela leva para contar o que não acabou a partida: a ordem que ligou, e se quem saiu era o Basilisco. */
  const ORDER = 3000, EJECT = 11300;
  const BUTTON = 7200, REVOLT = 3600;
  const reveal = (st) => 4300 + 700 * (R.REPTILES[st.total] + 1);
  const VOTES = 5000;

  /**
   * Os celulares não passam na frente da nave: quando os votos abrem, uma ordem liga ou alguém vai pro espaço, eles mandam olhar para
   * a mesa até a cena contar. A tela da espera é sempre a mesma: se só o fim tivesse uma, ela já contava que acabou. As regras já
   * andaram, e S.state já é o novo.
   */
  function paced(st) {
    if (S.table) return st;
    const was = S.was;
    S.was = st;
    if (was && was.match !== st.match) S.hold = null;
    else if (was && was.step !== st.step && R.LIVE.includes(was.phase)) {
      const opened = was.phase === 'vote' && st.last && (!was.last || was.last.step !== st.last.step) ? VOTES : 0;
      const scene = st.scene && (!was.scene || was.scene.n !== st.scene.n) ? st.scene.kind : '';
      const linked = st.motor > was.motor || st.estufa > was.estufa;
      const ended = st.phase === 'end' && LONG[st.why];
      const told = ended ? LONG[st.why] + reveal(st) : linked ? ORDER : scene === 'eject' ? EJECT : 0;
      const wait = opened + told + (told && scene === 'button' ? BUTTON : 0) + (told && st.revolted ? REVOLT : 0);
      if (wait) { const now = Date.now(); S.hold = { votes: now + opened, until: now + wait }; }
    }
    if (!S.hold) return st;
    const now = Date.now();
    clearTimeout(wake);
    if (now >= S.hold.until) { S.hold = null; rest(); return st; }
    const held = now < S.hold.votes ? 'votes' : 'end';
    wake = setTimeout(render, (held === 'votes' ? S.hold.votes : S.hold.until) - now + 20);
    return st.phase === 'end' ? { ...st, phase: 'command', step: st.step - 0.5, held } : { ...st, held };
  }

  function needsMe(st) {
    if (st.held || !st.aboard) return false;
    return { command: st.holder === st.me, vote: st.myVote === null, orders: st.me === st.captain, choice: st.me === st.engineer, button: st.me === st.captain, power: st.me === st.captain }[st.phase] || false;
  }

  /** Quem precisa decidir agora. */
  const onTurn = (st) => ({ orders: st.captain, button: st.captain, power: st.captain, choice: st.engineer })[st.phase];

  function notice(st) {
    const id = onTurn(st);
    if (!id || st.held || !byId(st, id).away) return '';
    return `<div class="banner"><span>${nameOf(st, id)} está sem sinal.</span>${isHost(st) ? ' <button class="link" data-action="skip">Voltar a rodada</button>' : ''}</div>`;
  }

  // ---------------------------------------------------------------- começo

  function hero() {
    const l = [1, 6, 0, 3, 7].map((i) => D.AV.prontos[i]);
    const boneco = (i, x, e, op) => `<g transform="translate(${x} 176) scale(${e})">${D.avatar(l[i], D.AV.completa(l[i]).cor, op)}</g>`;
    return `<svg class="hero-arte" viewBox="0 0 390 196" role="img" aria-label="Cinco tripulantes lado a lado. Um deles é um réptil disfarçado">${D.defs}
      <path d="M0 176H390V196H0Z" fill="#171046"/><path d="M0 176H390" stroke="#6E5BD0" stroke-width="3"/>
      ${boneco(0, 48, 1.15)}${boneco(1, 122, 1.15)}${boneco(3, 270, 1.15)}${boneco(4, 344, 1.15)}
      <g transform="translate(196 176) scale(1.4)">${D.AV.corpo(l[2], { roupa: () => D.roupaNave('verde'), semCabeca: true })}<g transform="translate(0 -72) scale(${D.K * 1.02})">${D.cabeca(l[2], { limpa: true })}${D.abertura()}</g></g></svg>`;
  }

  function homeView() {
    return `
      <header class="hero">
        <h1 class="logo">Reptiliano <span>Secreto</span></h1>
        ${hero()}
        <p class="tagline">A nave está voltando para casa, e tem réptil com roupa de gente a bordo. Descubra em quem dá para confiar antes que eles esquentem tudo.</p>
        <p class="quantos">De ${R.MIN_PLAYERS} a ${R.MAX_PLAYERS} pessoas, com papéis secretos, votação e muita acusação.</p>
      </header>
      ${resumeBox()}
      ${avatarBox ? avatarBox((a) => D.roupaNave(a.cor)) : ''}
      ${homeForm()}
      ${S.table ? '' : `<div class="bloco">${tableButton('btn btn-line cheio')}</div>`}
      <details class="howto"><summary>Como se joga</summary>${Guia.resumo(R)}</details>
      <a class="igoteca-link" href="https://igorcruzf.github.io/">Mais jogos na <b>Igoteca</b></a>`;
  }

  // ---------------------------------------------------------------- a espera

  const codeTiles = (code) => `<div class="code-tiles" role="img" aria-label="Código da sala: ${h(code.split('').join(' '))}">${code.split('').map((c) => `<span>${h(c)}</span>`).join('')}</div>`;

  const peopleList = (st) => `<ul class="people">${st.players.map((p) => `<li data-pessoa="${h(p.id)}" class="${p.online && !p.away ? '' : 'off'}">${face(st, p.id)}<b>${h(p.name)}</b><span class="meta">${[
    p.id === st.me ? 'você' : '', p.id === st.hostId ? 'organiza' : '', p.away ? 'ausente' : p.online ? '' : 'sem conexão',
  ].filter(Boolean).join(', ')}</span></li>`).join('')}</ul>`;

  const screenBox = (st) => `
    <section class="panel tela-caixa${st.hasScreen ? ' ligada' : ''}">
      ${st.hasScreen ? '<p><b>Tela da mesa ligada.</b> A nave aparece nela.</p>' : `
        <h3>Ligue a tela da mesa</h3>
        <div class="tela-como">${qr(tableUrl(st.code), 'QR code da tela da mesa')}
          <p>A nave fica bem mais bonita num <b>tablet, numa TV ou num celular a mais</b>, no meio da mesa. Aponte a câmera dele para este código. Na TV ou no computador, abra o jogo, toque em “Usar este aparelho como tela da mesa” e digite <b>${h(st.code)}</b>. Sem ela, a nave aparece no celular de cada um.</p></div>`}
    </section>`;

  function startButton(st, text) {
    const here = st.players.filter((p) => !p.away).length;
    const missing = Math.max(0, st.minPlayers - here);
    if (!isHost(st)) return `<p class="espera-texto">Esperando ${nameOf(st, st.hostId)} começar…</p>`;
    return `<button class="btn btn-go" data-action="start" ${missing ? 'disabled' : ''}>${missing ? `Falta${missing > 1 ? 'm' : ''} ${plural(missing, 'pessoa', 'pessoas')} para começar` : text}</button>`;
  }

  function lobbyView(st) {
    return `
      <section class="stage">
        <h2>Chame a tripulação</h2>
        <p class="lead">De ${R.MIN_PLAYERS} a ${R.MAX_PLAYERS} pessoas, cada uma no próprio celular. É só abrir o convite ou digitar o código.</p>
        ${codeTiles(st.code)}
        <div class="bloco convite"><button class="btn btn-line" data-action="share">Convidar</button>${trocaBtn('btn btn-line')}</div>
        <div class="bloco">
          <p class="section-title">${plural(st.players.length, 'pessoa', 'pessoas')} na sala</p>
          ${peopleList(st)}
        </div>
        <div class="bloco">${screenBox(st)}</div>
      </section>
      <footer class="dock">${startButton(st, 'Sortear os papéis')}</footer>`;
  }

  // ---------------------------------------------------------------- a partida

  /** Uma tela da partida: o que se lê, a peça e os botões. */
  const play = ({ title, lead = '', art, dock = '', links = [] }) => {
    piece = { ...piece, palco: art === 'ship' ? null : art };
    const row = links.filter(Boolean).join('');
    return `
      <section class="painel"><h2>${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}</section>
      <section class="palco">${art === 'ship' ? '<div class="nave-lugar" data-nave></div>' : '<div class="peca" data-peca="palco"></div>'}</section>
      <footer class="dock">${dock}${row ? `<div class="linha-links">${row}</div>` : ''}</footer>`;
  };
  const link = (action, text, extra = '') => `<button class="link" data-action="${action}" ${extra}>${text}</button>`;
  const go = (action, text, off = false) => `<button class="btn btn-go" data-action="${action}" ${off ? 'disabled' : ''}>${text}</button>`;

  const showsShip = (st) => (S.ship === null ? !st.hasScreen : S.ship);
  /** Os botões que estão em toda tela da partida. */
  const always = (st) => [st.playing ? link('sheet', 'Meu papel') : '', link('ship', showsShip(st) ? 'Ver a turma' : 'Ver a nave')];

  /** A turma no palco: o último voto de cada um, quem está no cargo e quem saiu da nave. */
  function crew(st, { action = '', why = () => '', votes = st.last && st.phase !== 'vote' ? st.last.votes : {} } = {}) {
    const pair = st.held === 'votes' ? [st.last.captain, st.last.engineer] : st.held ? [] : st.phase === 'command' ? [st.holder] : [st.captain, st.engineer];
    const people = st.order.map((id) => {
      const p = byId(st, id);
      const k = pair.indexOf(id);
      return who(st, id, {
        cargo: k === 0 && id ? 'quepe' : k === 1 ? 'capacete' : '',
        voto: id in votes ? votes[id] : null,
        some: !p.aboard,
        nota: !p.aboard ? (p.left ? 'saiu' : 'no espaço') : st.phase === 'vote' ? (p.voted ? 'votou' : 'pensando') : k === 0 ? N.capitao : k === 1 ? N.engenheiro : p.away ? 'sem sinal' : id === st.me ? 'você' : '',
        porque: action ? why(id) : '',
      });
    }).filter((p) => !action || (byId(st, p.id).aboard && p.id !== st.me));
    return (w, hh) => C.turma(w, hh, { gente: people, acao: action, sel: S.who });
  }
  const idle = (st) => (showsShip(st) ? 'ship' : crew(st));

  function commandView(st) {
    const can = st.aboard && (!st.holder || st.holder === st.me || byId(st, st.holder).away);
    const { titulo, sub } = Tela.chamada(st);
    if (S.quepe && can) {
      const barred = (id) => (st.barred.includes(id) ? 'Estava na última dupla eleita, e não pode agora.' : '');
      return play({
        title: `Quem vai ser ${N.engenheiro}?`,
        lead: 'Combine com a mesa e escolha. Depois, todo mundo vota.',
        art: crew(st, { action: 'who', why: barred, votes: {} }),
        dock: go('propose', S.who ? `Chamar ${nameOf(st, S.who)}` : 'Escolha alguém', !S.who),
        links: [link('quepe', 'Voltar'), link('sheet', 'Meu papel')],
      });
    }
    const mine = st.holder === st.me;
    return play({
      title: mine ? 'O quepe é seu' : h(titulo),
      lead: mine ? `Escolha quem vai com você. Depois desta votação, o quepe volta para a esquerda de quem passou para você.` : h(sub),
      art: idle(st),
      dock: can ? go('quepe', mine ? `Escolher ${N.engenheiro}` : 'O quepe está comigo') : '',
      links: [...always(st), st.radar ? link('radarAgain', 'Rever o radar') : ''],
    });
  }

  function voteView(st) {
    const alive = st.players.filter((p) => p.aboard);
    const missing = alive.filter((p) => !p.voted);
    const count = `Votaram ${alive.length - missing.length} de ${alive.length}.`;
    const asleep = missing.length && missing.every((p) => p.away);
    return play({
      title: 'Os dois no comando?',
      lead: st.aboard ? (st.myVote === null ? 'Os votos só abrem quando a última pessoa votar.' : count) : count,
      art: st.aboard ? (w, hh) => C.voto(w, hh, { capitao: who(st, st.captain), engenheiro: who(st, st.engineer), meu: st.myVote }) : crew(st, { votes: {} }),
      dock: isHost(st) && asleep ? go('open', `Abrir sem ${h(lista(missing.map((p) => p.name)))}`) : '',
      links: [st.playing ? link('sheet', 'Meu papel') : '', st.me === st.captain ? link('withdraw', 'Chamar outra pessoa') : ''],
    });
  }

  const hand = (st) => (w, hh) => C.ordens(w, hh, { cartas: st.hand, sel: S.sel });

  function ordersView(st) {
    const cap = nameOf(st, st.captain);
    const eng = nameOf(st, st.engineer);
    if (st.me !== st.captain) {
      return play({
        title: `${cap} abre três ordens`,
        lead: st.me === st.engineer ? 'Duas delas já chegam aqui. Até uma ligar, vocês dois não falam.' : `Uma vai para o lixo, duas vão para ${eng}.`,
        art: idle(st), links: always(st),
      });
    }
    return play({
      title: 'Jogue uma ordem fora',
      lead: `As outras duas vão para ${eng}. Até uma ligar, vocês dois não falam.`,
      art: hand(st),
      dock: go('drop', S.sel < 0 ? 'Escolha uma ordem' : `Jogar ${N[st.hand[S.sel]]} fora`, S.sel < 0),
      links: [link('sheet', 'Meu papel')],
    });
  }

  function choiceView(st) {
    const cap = nameOf(st, st.captain);
    if (st.me !== st.engineer) {
      return play({ title: `Agora é com ${nameOf(st, st.engineer)}`, lead: st.me === st.captain ? 'De duas ordens, só uma liga. Ainda sem falar.' : 'De duas ordens, só uma liga.', art: idle(st), links: always(st) });
    }
    const press = st.buttonOn && !st.refused;
    return play({
      title: 'Jogue uma fora, e a outra liga',
      lead: st.refused ? `${cap} não quis apertar o botão. Uma das duas vai ligar.` : 'A que sobrar liga na hora. Até lá, sem falar.',
      art: hand(st),
      dock: `${go('enact', S.sel < 0 ? 'Escolha a que vai fora' : `Jogar ${N[st.hand[S.sel]]} fora e ligar ${N[st.hand[1 - S.sel]]}`, S.sel < 0)}${press ? '<button class="btn btn-red" data-action="press">Apertar o botão vermelho</button>' : ''}`,
      links: [link('sheet', 'Meu papel')],
    });
  }

  function buttonView(st) {
    const eng = nameOf(st, st.engineer);
    if (st.me !== st.captain) return play({ title: st.me === st.engineer ? 'Você quer apertar o botão' : `${eng} quer apertar o botão`, lead: `${nameOf(st, st.captain)} decide: os dois juntos, ou nada.`, art: idle(st), links: always(st) });
    return play({
      title: `${eng} quer apertar o botão`,
      lead: `Se você apertar junto, as duas ordens vão pro espaço e o ${N.motim} avança. Se não, uma delas liga.`,
      art: (w, hh) => C.botao(w, hh),
      dock: '<div class="dock-dois"><button class="btn btn-line" data-action="answer" data-yes="0">Não apertar</button><button class="btn btn-red" data-action="answer" data-yes="1">Apertar junto</button></div>',
      links: [link('sheet', 'Meu papel')],
    });
  }

  const POWER = {
    exam: { title: 'Examine o sangue de alguém', lead: 'O resultado aparece só para você. Contar ou mentir é com você.', button: (x) => `Examinar ${x}`, why: (st, id) => (st.examined.includes(id) ? 'Essa pessoa já fez o exame.' : '') },
    pass: { title: 'Passe o quepe para alguém', lead: 'Essa pessoa comanda a próxima votação. Depois, o quepe volta para a sua esquerda.', button: (x) => `Passar o quepe para ${x}` },
    eject: { title: 'Mande alguém pro espaço', lead: `Se for o ${N.lider}, a ${N.tripulacao} vence. Se não for, o papel continua em segredo.`, button: (x) => `Mandar ${x} pro espaço` },
  };

  function powerView(st) {
    if (st.me !== st.captain) return play({ title: `${nameOf(st, st.captain)} tem um poder`, lead: `${PODER[st.power]}: a escolha é no celular.`, art: idle(st), links: always(st) });
    if (st.power === 'radar') {
      return play({ title: 'Ligue o radar', lead: 'Você vê as três próximas ordens, sem mudar nada. Ninguém mais vê.', art: (w, hh) => C.radar(w, hh, { cartas: [null, null, null] }), dock: go('radar', 'Ver as três ordens'), links: [link('sheet', 'Meu papel')] });
    }
    const p = POWER[st.power];
    return play({
      title: p.title, lead: p.lead,
      art: crew(st, { action: 'who', why: (id) => (p.why ? p.why(st, id) : ''), votes: {} }),
      dock: go('use', S.who ? p.button(nameOf(st, S.who)) : 'Escolha alguém', !S.who),
      links: [link('sheet', 'Meu papel')],
    });
  }

  /** O que só esta pessoa ficou sabendo, e ainda não guardou: vem antes de qualquer outra coisa. */
  function newsView(st) {
    const x = st.exams[S.exams];
    if (x) return play({ title: 'O resultado do exame', lead: 'Só você está vendo. Contar ou mentir é com você.', art: (w, hh) => C.exame(w, hh, { pessoa: who(st, x.who), frio: x.cold }), dock: go('examOk', 'Guardar') });
    if (st.radar && S.radar !== radarKey(st)) return play({ title: 'As três próximas ordens', lead: 'Só você está vendo. Elas continuam na pilha, nesta ordem.', art: (w, hh) => C.radar(w, hh, { cartas: st.radar }), dock: go('radarOk', 'Guardar') });
    return '';
  }
  const radarKey = (st) => `${st.match}:${st.motor}:${st.estufa}`;

  function heldView(st) {
    const ship = showsShip(st);
    return play({ title: st.held === 'votes' ? 'Os votos abriram' : 'Olhem a nave', lead: ship ? '' : st.held === 'votes' ? 'Olhem a nave, na tela da mesa.' : 'Ela conta o que aconteceu.', art: ship ? 'ship' : crew(st, { votes: {} }) });
  }

  function matchView(st) {
    if (st.held) return heldView(st);
    const news = st.playing && ['command', 'vote'].includes(st.phase) ? newsView(st) : '';
    const html = news || { command: commandView, vote: voteView, orders: ordersView, choice: choiceView, button: buttonView, power: powerView }[st.phase](st);
    const told = st.playing && !st.aboard ? 'Você está no espaço: acompanhe, mas não conte nada.' : !st.playing ? 'Você chegou no meio. Assista, e entre na próxima partida.' : '';
    return told ? html.replace('<section class="painel">', `<section class="painel"><p class="recado">${told}</p>`) : html;
  }

  // ---------------------------------------------------------------- a folha do zíper

  function sheetView(st) {
    const known = (id) => nameIn(st, id);
    const chief = st.allies.find((x) => x.role === 'chief');
    const others = st.allies.filter((x) => x.role === 'reptile').map((x) => known(x.id));
    const sabe = { chefe: chief && known(chief.id), outros: st.role === 'reptile' ? others : [], aliado: st.role === 'chief' ? others[0] : '', exames: st.exams.slice(0, S.exams).map((x) => ({ nome: known(x.who), frio: x.cold })) };
    piece.papel = (w, hh) => C.papel(w, hh, { a: 0, role: st.role, avatar: st.avatars[st.me], traje: st.suits[st.me], sabe });
    return `<div class="folha-papel" role="dialog" aria-label="Seu papel">
      <p class="lead"><b>Puxe o zíper para baixo</b> e veja quem você é. Soltou, fechou.</p>
      <div class="peca" data-peca="papel"></div>
      <div class="folha-pe"><button class="btn btn-go" data-action="sheetClose">${S.seen === st.match ? 'Fechar' : 'Já vi quem eu sou'}</button></div>
    </div>`;
  }

  // ---------------------------------------------------------------- o fim

  const ROLE = { crew: N.tripulante, reptile: N.reptiliano, chief: N.lider };

  /** O que passou por cada mão: agora que acabou, dá para conferir quem mentiu. */
  function historyList(st) {
    const o = (x) => `<b class="ordem ${x}">${N[x]}</b>`;
    const does = { exam: (a, b) => `${a} examinou ${b}.`, pass: (a, b) => `${a} passou o quepe para ${b}.`, eject: (a, b) => `${a} mandou ${b} pro espaço.`, radar: (a) => `${a} usou o radar.` };
    return st.history.map((x) => {
      if (x.revolt) return `<li><b>${N.motim}!</b> Ligou ${o(x.order)}, a de cima da pilha.</li>`;
      const a = nameOf(st, x.captain);
      const b = nameOf(st, x.engineer);
      if (!x.passed) return `<li class="nao">${a} e ${b}: a mesa não deixou.</li>`;
      if (!x.drawn) return `<li>${a} e ${b}: a mesa deixou, e ${b} era o ${N.lider}.</li>`;
      return `<li>${a} abriu ${lista(x.drawn.map(o))}${x.captainDropped ? ` e jogou ${o(x.captainDropped)} fora` : ''}.${x.button ? ` Com ${b}, apertou o botão vermelho.` : x.order ? ` ${b} ligou ${o(x.order)}.` : ''}${x.power ? ` ${does[x.power](a, x.target ? nameOf(st, x.target) : '')}` : ''}</li>`;
    }).join('');
  }

  function endView(st) {
    const { titulo, sub } = Tela.fim(st);
    const people = st.order.map((id) => { const p = byId(st, id); return who(st, id, { papel: p.role, nota: ROLE[p.role] }); });
    piece = { fim: (w, hh) => C.turma(w, hh, { gente: people, mh: 112 }) };
    const mine = st.role && st.won ? ((st.role === 'crew') === (st.won === 'crew') ? 'Você venceu.' : 'Não foi dessa vez.') : '';
    return `
      <section class="stage final">
        <h2 class="${st.won || ''}">${h(titulo)}</h2>
        <p class="lead">${h(sub)} ${mine}</p>
        <div class="peca fim" data-peca="fim" style="--l:${Math.ceil(people.length / 3)};--w:${Math.ceil(people.length / 5)}"></div>
        <details class="howto"><summary>O que passou em cada mão</summary><ol class="historia">${historyList(st)}</ol></details>
        <div class="bloco">${trocaBtn('btn btn-line cheio')}</div>
      </section>
      <footer class="dock">${startButton(st, 'Jogar de novo')}</footer>`;
  }

  function gameView(st) {
    piece = {};
    if (st.phase === 'lobby') return lobbyView(st);
    if (st.phase === 'end') return endView(st);
    return matchView(st) + (S.sheet && st.playing ? sheetView(st) : '');
  }

  // ---------------------------------------------------------------- a tela do meio da mesa

  const menu = () => `
    <details class="tm-menu"><summary aria-label="Opções desta tela">⋯</summary>
      <div>${document.fullscreenEnabled ? '<button class="btn btn-line fino" data-action="tableFull">Tela cheia</button>' : ''}<button class="btn btn-line fino" data-action="tableOff">Desligar</button></div>
    </details>`;

  function tableView(st) {
    dress(st);
    if (st.wentTo && st.wentTo.game) {
      return `<div class="tm tm-espera"><div class="tm-convite"><h1 class="logo">Reptiliano <span>Secreto</span></h1><h2>A mesa foi para outro jogo</h2><p>Quando voltarem, abram uma sala nova por aqui.</p><button class="btn btn-go" data-action="tableNew">Abrir uma sala nova</button></div>${menu()}</div>`;
    }
    if (st.phase === 'lobby') {
      return `
        <div class="tm tm-espera">
          <div class="tm-convite"><h1 class="logo">Reptiliano <span>Secreto</span></h1>${qr(inviteUrl(st.code))}<p>Entrem com a câmera do celular, ou pelo código:</p>${codeTiles(st.code)}</div>
          <div class="tm-gente"><h2>${st.players.length ? plural(st.players.length, 'pessoa', 'pessoas') : 'Ninguém entrou ainda'}</h2>${peopleList(st)}
            <p>${st.players.length ? `${nameOf(st, st.hostId)} começa a partida pelo celular.` : 'Quem entrar primeiro organiza a sala.'}</p></div>
          ${menu()}
        </div>`;
    }
    return `<div class="tm tm-nave"><div class="nave-lugar" data-nave></div>${menu()}</div>`;
  }

  // ---------------------------------------------------------------- redesenho

  /** A partida andou: some o que era do momento de antes. Na primeira vez, a folha do papel já vem aberta. */
  /** O que a pessoa já viu e guardou continua guardado se a página recarregar: a folha do resultado não abre de novo na mesa. */
  const KEEP = 'reptiliano-secreto:guardou';
  const kept = (st) => { try { const k = JSON.parse(localStorage.getItem(KEEP)); return k && k.id === `${st.code}:${st.match}` ? { exams: Number(k.exams) || 0, radar: k.radar || null } : {}; } catch { return {}; } };
  const keep = (st, what) => { local(what); try { localStorage.setItem(KEEP, JSON.stringify({ id: `${st.code}:${st.match}`, exams: S.exams, radar: S.radar })); } catch { /* sem memória, só não lembra */ } };

  function before(st, moved) {
    dress(st);
    if (S.state && S.state !== st) dress(S.state);
    if (moved) Object.assign(S, { quepe: false, who: null, sel: -1 });
    if (S.match !== st.match) Object.assign(S, { match: st.match, exams: 0, radar: null, sheet: false, ship: null }, kept(st));
    if (S.table) return;
    if (R.LIVE.includes(st.phase) && st.playing && S.seen !== st.match) S.sheet = true;
    if (st.phase === 'end' || st.phase === 'lobby') S.sheet = false;
    if (S.who && !byId(st, S.who).aboard) S.who = null;
  }

  /** Desenha as peças no espaço que sobrou para cada uma. */
  function paint() {
    document.querySelectorAll('#app [data-peca]').forEach((el) => {
      const f = piece[el.dataset.peca];
      if (!f) return;
      const focus = el.contains(document.activeElement) ? document.activeElement.getAttribute('data-player') || document.activeElement.getAttribute('data-i') || document.activeElement.getAttribute('data-yes') : null;
      const r = f(el.clientWidth || 358, el.clientHeight || 400);
      el.innerHTML = r.svg;
      Object.assign(el, { k: r.k, m: r.m });
      if (focus !== null) { const b = [...el.querySelectorAll('[data-action]')].find((x) => [x.dataset.player, x.dataset.i, x.dataset.yes].includes(focus)); if (b) b.focus({ preventScroll: true }); }
    });
  }

  function after(st) {
    paint();
    const el = document.querySelector('#app [data-nave]');
    ship.monta(el);
    if (el || S.table || !st.hasScreen) ship.mostra(S.state);
  }
  window.addEventListener('resize', () => { if (!drag) paint(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!drag) paint(); });

  // ---------------------------------------------------------------- toques

  const local = (change) => { Object.assign(S, change); render(); };

  const actions = {
    start: () => act('start'),
    // a folha e o palco
    sheet: () => local({ sheet: true }),
    sheetClose: (el, st) => local({ sheet: false, seen: st.match }),
    ship: (el, st) => local({ ship: !showsShip(st) }),
    examOk: (el, st) => keep(st, { exams: S.exams + 1 }),
    radarOk: (el, st) => keep(st, { radar: radarKey(st) }),
    radarAgain: () => local({ radar: null }),
    // a dupla
    quepe: () => local({ quepe: !S.quepe, who: null }),
    who(el, st) {
      const id = el.dataset.player;
      if (S.quepe && st.barred.includes(id)) return toast('Essa pessoa estava na última dupla eleita, e não pode agora.');
      if (st.phase === 'power' && st.power === 'exam' && st.examined.includes(id)) return toast('Essa pessoa já fez o exame.');
      return local({ who: S.who === id ? null : id });
    },
    propose: () => act('propose', { who: S.who }),
    async withdraw() { if (await ask('Desfazer a dupla e chamar outra pessoa? Não conta para o Motim.', 'Desfazer')) act('withdraw'); },
    // o voto
    vote: (el) => act('vote', { yes: el.dataset.yes === 'true' }),
    unvote: () => act('vote', { yes: null }),
    async open() { if (await ask('Abrir os votos sem esperar quem está sem sinal? Vale a maioria de quem votou.', 'Abrir')) act('open'); },
    // as ordens
    pick: (el) => local({ sel: S.sel === Number(el.dataset.i) ? -1 : Number(el.dataset.i) }),
    drop: () => throwAway(S.sel),
    enact: () => throwAway(S.sel),
    press: () => act('press'),
    answer: (el) => act('answer', { yes: el.dataset.yes === '1' }),
    // os poderes
    radar: () => act('radar'),
    async use(el, st) {
      const id = S.who;
      if (st.power === 'eject' && !(await ask(`Mandar ${nameIn(st, id)} pro espaço? Essa pessoa sai da partida, e não tem volta.`, 'Mandar'))) return;
      act(st.power, { who: id });
    },
    async skip(el, st) {
      if (await ask(`Voltar a rodada sem ${nameIn(st, onTurn(st))}? As ordens vão para o lixo, e a mesa escolhe outra dupla.`, 'Voltar a rodada', { noLabel: 'Cancelar' })) act('skip');
    },
  };

  /** A carta `i` vai fora. Para o Engenheiro, isso liga a outra. */
  function discard(i) {
    const st = S.state;
    return st.phase === 'choice' ? act('enact', { i: 1 - i }) : act('drop', { i });
  }

  /** A carta voa até a escotilha, e só então a jogada vale. */
  function throwAway(i, from = { dx: 0, dy: 0 }) {
    const el = document.querySelector('#app [data-peca="palco"]');
    const g = el && el.querySelector(`[data-action="pick"][data-i="${i}"]`);
    if (!S.state || !S.state.hand) { drag = null; render(); return; } // a rodada voltou com a carta no dedo
    if (!g || !el.m || CALMO || i < 0) { drag = null; if (!discard(i)) render(); return; }
    const q = S.state.hand.length;
    const step = S.state.step;
    drag = { kind: 'fly' }; // segura o redesenho enquanto ela voa
    g.parentNode.append(g);
    const t0 = performance.now();
    const fly = (t) => {
      const some = Math.min(1, (t - t0) / 460);
      g.setAttribute('transform', C.lugarDaCarta(el.m, i, q, { ...from, some: Math.max(.001, some) }));
      if (some < 1) return void requestAnimationFrame(fly);
      drag = null;
      if (S.state && S.state.step === step && discard(i)) return;
      render();
    };
    requestAnimationFrame(fly);
  }

  // ---------------------------------------------------------------- arrastar: o zíper e as cartas

  document.addEventListener('pointerdown', (e) => {
    if (drag || !e.target.closest || !S.state) return;
    const el = e.target.closest('[data-peca]');
    if (!el || !el.k) return;
    if (e.target.closest('[data-ziper]')) {
      drag = { kind: 'zip', el, id: e.pointerId, y: e.clientY, a: 0 };
      grab(el, e);
      return;
    }
    const card = e.target.closest('[data-action="pick"]');
    if (card && !Base.resting()) drag = { kind: 'card', el, card, i: Number(card.dataset.i), id: e.pointerId, x: e.clientX, y: e.clientY, on: false, step: S.state.step };
  });
  const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { /* o window resolve */ } };

  window.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const { el } = drag;
    const dy = (e.clientY - drag.y) / el.k;
    if (drag.kind === 'zip') {
      drag.a = Math.max(0, Math.min(1, dy / C.CURSO));
      C.abre(el, drag.a);
      return;
    }
    const dx = (e.clientX - drag.x) / el.k;
    if (!S.state || S.state.step !== drag.step) { drag = null; render(); return; } // a rodada andou com a carta no dedo
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
      drag.on = true;
      grab(el, e);
      drag.card.parentNode.append(drag.card);
    }
    Object.assign(drag, { dx, dy });
    drag.card.setAttribute('transform', C.lugarDaCarta(el.m, drag.i, S.state.hand.length, { dx, dy, pega: true }));
    const hole = el.querySelector('[data-boca]');
    if (hole) hole.setAttribute('opacity', C.noAlvo(el.m, drag.i, dx, dy) ? .7 : .2);
  });

  /** O zíper fecha sozinho quando o dedo solta. */
  function zipUp(el, from) {
    if (CALMO || from < .02) return C.abre(el, 0);
    const t0 = performance.now();
    const step = (t) => { const q = Math.min(1, (t - t0) / (380 * from + 60)); if (!el.isConnected || drag) return; C.abre(el, from * (1 - q) ** 2); if (q < 1) requestAnimationFrame(step); };
    return requestAnimationFrame(step);
  }

  function letGo(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (d.kind === 'zip') { zipUp(d.el, d.a); if (S.pending) render(); return; }
    if (!d.on) { if (S.pending) render(); return; } // foi só um toque: quem cuida é o clique
    if (e.type !== 'pointercancel' && S.state && S.state.step === d.step && C.noAlvo(d.el.m, d.i, d.dx, d.dy)) return throwAway(d.i, { dx: d.dx, dy: d.dy });
    render();
  }
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);

  // No teclado: Enter e espaço tocam nos desenhos que são botões, e seguram o zíper aberto.
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('svg [role="button"]');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    if (el.hasAttribute('data-ziper')) { const p = el.closest('[data-peca]'); C.abre(p, 1); const z = p.querySelector('[data-ziper]'); if (z) z.focus(); } else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  document.addEventListener('keyup', (e) => { const p = e.target.closest && e.target.closest('[data-peca="papel"]'); if (p) { C.abre(p, 0); const z = p.querySelector('[data-ziper]'); if (z) z.focus(); } });

  start();
})();
