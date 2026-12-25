// A nave que todo mundo vê: liga a partida (viewFor) ao desenho (nave.js). Serve para a tela do meio da mesa e, sem ela, para o
// celular de cada um.
//
// As regras resolvem tudo num evento só, e a nave conta aos poucos: abre os votos, leva a dupla à sala de comando, vira a ordem,
// encena o poder. `cenas` traduz a mudança de uma visão para a outra numa fila de estados da nave, sem adiantar nada. Só usa o que a
// mesa inteira já sabe: a visão entra aqui sem papel, carta, voto fechado nem resultado.
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports;
  const N = NODE ? require('./nomes.js') : root.NOMES;
  const D = NODE ? require('./desenho.js') : root.Desenho;

  const KIND = { exam: 'exame', eject: 'espaco', radar: 'radar', pass: 'troca', button: 'botao' };
  const ROLE = { crew: 'tripulante', reptile: 'reptiliano', chief: 'lider' };
  const PODER = { exam: N.poder.exame, eject: N.poder.espaco, radar: N.poder.radar, pass: N.poder.troca };

  const nome = (st, id) => (st.players.find((p) => p.id === id) || { name: 'Alguém' }).name;
  const lista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);

  /** Quem joga, sempre na mesma ordem: a do começo da partida. */
  const turma = (st) => st.order.map((id) => st.players.find((p) => p.id === id)).filter(Boolean);

  function fim(st) {
    const chefe = st.players.find((p) => p.role === 'chief'), quem = chefe ? chefe.name : 'Alguém';
    const titulo = st.won === 'crew' ? `A ${N.tripulacao} venceu!` : st.won === 'reptiles' ? `Os ${N.reptilianos} venceram!` : 'Partida encerrada';
    const sub = {
      motor: `Cinco ${N.motores}: a nave chegou em casa.`,
      estufa: `Seis ${N.estufas}: a nave é deles.`,
      elected: `${quem} era o ${N.lider}, e virou ${N.engenheiro} com a nave quente.`,
      ejected: `${quem} era o ${N.lider}, e foi pro espaço.`,
      left: chefe && chefe.left ? `${quem} era o ${N.lider}, e saiu da sala.` : 'Ficou gente de menos na nave.',
      stopped: 'Ninguém venceu.',
    }[st.why];
    return { titulo, sub };
  }

  /** O que dizer enquanto a mesa escolhe a próxima dupla. */
  function chamada(st) {
    const barrados = st.barred.filter((id) => (st.players.find((p) => p.id === id) || {}).aboard);
    const fora = barrados.length ? ` ${lista(barrados.map((id) => nome(st, id)))} não ${barrados.length > 1 ? 'podem' : 'pode'} ser ${N.engenheiro}.` : '';
    if (st.holder) return { titulo: `O quepe está com ${nome(st, st.holder)}`, sub: `Quem vai ser ${N.engenheiro}?${fora}` };
    return { titulo: 'Quem vai para o comando?', sub: fora ? fora.trim() : 'Quem está com o quepe chama alguém.' };
  }

  /** O retrato da partida, como está, sem contar nada de antes. */
  function retrato(st, op = {}) {
    const dupla = st.captain && st.engineer ? [st.captain, st.engineer] : null;
    const votos = st.last ? st.last.votes : {};
    const base = {
      total: st.total, motores: st.motor, estufas: st.estufa, motim: st.revolt, pilha: st.pile, dupla: null, cargo: null, cena: null, fase: 'jogo', titulo: '', sub: '',
      pessoas: turma(st).map((p) => ({ id: p.id, nome: p.name, avatar: st.avatars[p.id], traje: st.suits[p.id], fora: !p.aboard, votou: p.voted, voto: st.phase === 'vote' || !(p.id in votos) ? null : votos[p.id] })),
    };
    if (st.phase === 'command') Object.assign(base, chamada(st), { cargo: st.holder ? [st.holder] : null });
    if (st.phase === 'vote') Object.assign(base, { fase: 'votacao', dupla });
    if (st.phase === 'orders') Object.assign(base, { fase: 'capitao', cargo: dupla });
    if (st.phase === 'choice') Object.assign(base, { fase: 'engenheiro', cargo: dupla, pedido: st.refused ? 'nao' : null });
    if (st.phase === 'button') Object.assign(base, { fase: 'engenheiro', cargo: dupla, pedido: 'quer' });
    if (st.phase === 'power') Object.assign(base, { cargo: dupla, titulo: `${nome(st, st.captain)} tem um poder`, sub: `${PODER[st.power]}: a escolha é no celular.` });
    if (st.phase === 'end') Object.assign(base, { fase: 'fim', fim: { vence: st.won === 'crew' ? 'tripulacao' : st.won === 'reptiles' ? 'reptilianos' : null }, ...fim(st), pessoas: base.pessoas.map((p) => ({ ...p, fora: false, votou: false, voto: null, papel: ROLE[(st.players.find((x) => x.id === p.id) || {}).role] })) });
    return { ...base, ...op };
  }

  /**
   * De uma visão para a seguinte: a fila de estados da nave. `ms` é o mínimo que cada um fica; `quieta` espera a cena acabar.
   * @returns {{estado: object, ms: number, quieta?: boolean}[]}
   */
  function cenas(antes, st) {
    if (!antes || antes.match !== st.match || antes.phase === 'end') return [{ estado: retrato(st), ms: 0 }];
    const l = [], parado = { motores: antes.motor, estufas: antes.estufa, motim: antes.revolt };
    const cargo = antes.captain && antes.engineer && antes.phase !== 'vote' ? [antes.captain, antes.engineer] : null;
    const foraAntes = (id) => { const p = antes.players.find((x) => x.id === id); return !p || !p.aboard; };
    const pessoasAntes = () => retrato(st).pessoas.map((p) => ({ ...p, fora: foraAntes(p.id), papel: undefined }));

    // os votos abriram
    if (antes.phase === 'vote' && st.phase !== 'vote' && st.last && st.last.step !== (antes.last || {}).step) {
      const { captain, engineer, votes, passed } = st.last;
      const abertos = { fase: 'revelado', dupla: [captain, engineer], emprestado: !!antes.holder, cargo: null, cena: null, ...parado, pessoas: pessoasAntes().map((p) => ({ ...p, votou: p.id in votes, voto: p.id in votes ? votes[p.id] : null })) };
      l.push({ estado: { ...retrato(st), ...abertos }, ms: 5200 });
      if (passed && st.phase === 'orders') l.push({ estado: { ...retrato(st), ...parado }, ms: 2200 });
    }
    const cena = st.scene && (!antes.scene || antes.scene.n !== st.scene.n) ? { n: st.scene.n, tipo: KIND[st.scene.kind], por: st.scene.by, quem: st.scene.who, era: st.why === 'ejected' } : null;
    const meio = (op) => ({ ...retrato(st), fase: 'jogo', cargo, dupla: null, cena: null, titulo: '', sub: '', pessoas: pessoasAntes(), ...op });

    // o botão vermelho vem antes do Motim que ele pode provocar
    if (cena && cena.tipo === 'botao') l.push({ estado: meio({ cargo: [cena.por, cena.quem], ...parado, motim: antes.revolt + 1, cena }), ms: 0, quieta: true });
    // uma ordem ligou
    if (st.motor > antes.motor || st.estufa > antes.estufa) l.push({ estado: meio({ cargo: st.revolted ? null : cargo, revolta: st.revolted }), ms: 0, quieta: true });
    if (cena && cena.tipo !== 'botao') l.push({ estado: meio({ cargo: cena.tipo === 'troca' ? [cena.quem] : [cena.por], cena, ...(st.phase === 'end' ? {} : chamada(st)) }), ms: 0, quieta: true });

    l.push({ estado: retrato(st), ms: 0 });
    return l;
  }

  /** A nave na página: um canvas só, que vai de tela em tela, e a fila do que falta mostrar. */
  function abre({ Nave, calmo = false, mao = false }) {
    const canvas = document.createElement('canvas'); canvas.setAttribute('role', 'img'); const ctx = canvas.getContext('2d');
    const novo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
    const imagem = (svg, w, h) => new Promise((ok, erro) => { const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), i = new Image(); i.onload = () => { const c = novo(w, h); c.getContext('2d').drawImage(i, 0, 0, w, h); URL.revokeObjectURL(u); ok(c); }; i.onerror = () => { URL.revokeObjectURL(u); erro(new Error('desenho')); }; i.src = u; });
    const nave = Nave.criar({ tela: novo, imagem }); nave.calma(calmo);
    let lugar = null, W = 0, H = 0, relogio = 0, ultimo = 0, pronta = false, abrindo = null, ultima = null, partida = null, desde = 0, atual = null, vivo = false, erro = false;
    const fila = [];
    const desenha = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); nave.quadro(ctx, W, H, relogio); };
    function mede() {
      if (!lugar || !lugar.isConnected) return; const r = lugar.getBoundingClientRect(); if (!r.width || !r.height) return;
      const d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (r.width * r.height))), w = Math.round(r.width * d), h = Math.round(r.height * d);
      nave.janela({ px: w / r.width, mao, curta: mao || r.height < 380 }); // as letras têm um tamanho mínimo
      if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; if (pronta && atual) desenha(); }
    }
    function anda() {
      if (!fila.length) return;
      if (atual && (relogio - desde < atual.ms || (atual.quieta && relogio - desde < 60000 && (relogio - desde < 120 || nave.ocupada())))) return;
      atual = fila.shift(); desde = relogio; nave.mudar(atual.estado, relogio); canvas.setAttribute('aria-label', `A nave por dentro. ${atual.estado.titulo || ''} ${atual.estado.sub || ''}`.trim());
    }
    function passo(t) {
      if (!vivo) return; const dt = Math.min(50, t - ultimo); ultimo = t;
      if (pronta && lugar && lugar.isConnected && W && document.visibilityState !== 'hidden') { relogio += dt; anda(); if (atual) desenha(); }
      requestAnimationFrame(passo);
    }
    function liga() { if (!vivo) { vivo = true; requestAnimationFrame((t) => { ultimo = t; passo(t); }); } }
    function prepara() {
      if (abrindo) return;
      const fontes = document.fonts && document.fonts.load ? Promise.all(['800 30px Unbounded', '800 20px Figtree', '700 20px Figtree', '600 20px Figtree'].map((f) => document.fonts.load(f))).catch(() => {}) : Promise.resolve();
      abrindo = Promise.race([fontes, new Promise((ok) => setTimeout(ok, 2500))]).then(() => nave.preparar(Math.min(2.6, Math.max(1.6, (window.devicePixelRatio || 1) * 1.3)))).then(() => { pronta = true; mede(); if (lugar) lugar.dataset.pronta = '1'; }).catch(() => { erro = true; abrindo = null; if (lugar) lugar.dataset.erro = '1'; });
    }
    if (window.ResizeObserver) { const o = new ResizeObserver(mede); o.observe(canvas); }
    window.addEventListener('resize', mede);
    return {
      canvas,
      /** Põe a nave neste lugar da página. O redesenho troca o HTML, e o canvas continua o mesmo. */
      monta(el) { if (!el) { lugar = null; return; } lugar = el; if (canvas.parentElement !== el) el.prepend(canvas); if (pronta) el.dataset.pronta = '1'; if (erro) el.dataset.erro = '1'; prepara(); mede(); liga(); },
      /** Chegou uma visão nova: entra na fila do que mostrar. */
      mostra(st) {
        if (!st.total) return;
        if (partida !== st.match) { partida = st.match; ultima = null; fila.length = 0; atual = null; nave.zerar(); }
        const novas = cenas(ultima, st); ultima = st;
        // só mudou quem já votou: troca o último da fila, para não juntar um estado por voto
        if (novas.length === 1 && fila.length && fila[fila.length - 1].estado.fase === novas[0].estado.fase && !fila[fila.length - 1].estado.cena) fila.pop();
        fila.push(...novas);
        while (fila.length > 8) fila.shift(); // ficou para trás: pula o mais velho
      },
      /** Ainda está contando o que aconteceu? */
      contando: () => fila.length > 0 || (pronta && nave.ocupada()),
      fecha() { vivo = false; lugar = null; ultima = null; partida = null; atual = null; fila.length = 0; nave.zerar(); },
    };
  }

  const api = { abre, cenas, retrato, chamada, fim, turma, nome, lista, PODER };
  if (NODE) module.exports = api;
  else root.Tela = api;
  void D;
})(typeof window !== 'undefined' ? window : globalThis);
