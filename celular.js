// O que fica na mão de cada pessoa: as peças das telas do celular, em SVG.
//
// Cada peça recebe o espaço que tem, em px, e se arruma nele: em pé, uma coisa embaixo da outra; deitada, lado a lado. Devolve
// { svg, k }, com k = quantos px vale uma unidade do desenho (para o dedo que arrasta). O que se toca leva data-action, como os botões.
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports;
  const D = NODE ? require('./desenho.js') : root.Desenho;
  const N = NODE ? require('./nomes.js') : root.NOMES;
  const { n, TRAJES, COR } = D, { CREME, TINTA, AMBAR } = COR;
  const T = 'Unbounded, sans-serif', F = 'Figtree, sans-serif', LILAS = '#CFC5EC';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  /** Um texto numa linha. `cabe`: a largura que ele pode ocupar; passou disso, encolhe. */
  const t = (x, y, s, z, { f = F, w = 700, a = 'start', c = CREME, o = 1, cabe = 0 } = {}) => { const larg = Array.from(String(s)).length * z * (f === T ? .72 : .53); if (cabe && larg > cabe) z = Math.max(z * .62, z * cabe / larg); return `<text x="${n(x)}" y="${n(y)}" font-family="${f}" font-weight="${w}" font-size="${n(z)}" text-anchor="${a}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}>${esc(s)}</text>`; };
  /** Um nome comprido num lugar apertado: encolhe um pouco, e daí vira "Maria F.". */
  function curto(s, larg, z) { const cabe = (q) => Array.from(q).length * z * .53 * .84 <= larg; if (cabe(s)) return s; const [a, ...b] = s.split(/\s+/), c = b.length ? `${a} ${b[b.length - 1][0]}.` : a; if (cabe(c)) return c; const m = Math.max(3, Math.floor(larg / (z * .53 * .84)) - 1); return `${Array.from(a).slice(0, m).join('')}…`; }
  const linhas = (x, y, l, z, lh, o) => l.map((s, i) => t(x, y + i * lh, s, z, o)).join('');
  const mis = (a, b, k) => a + (b - a) * k, lim = (v) => Math.max(0, Math.min(1, v));
  /** O espaço em unidades: a peça precisa de pelo menos mw x mh, e o que sobrar é folga. */
  function espaco(w, h, mw, mh, teto = 1.9) { const k = Math.min(w / mw, h / mh, teto); return { k, W: w / k, H: h / k }; }
  const fecha = ({ k, W, H }, corpo, x = 0, y = 0) => ({ k, svg: D.svg(n(W), n(H), corpo, n(x), n(y)).replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" ').replace(/ width="[^"]*" height="[^"]*"/, '') });
  /** O que faz de um desenho um botão: o toque é o da página, e o teclado também chega nele. */
  const toca = (acao, rotulo, dados = '', ligado) => `data-action="${acao}" role="button" tabindex="0" aria-label="${esc(rotulo)}"${ligado === undefined ? '' : ` aria-pressed="${!!ligado}"`} ${dados} style="cursor:pointer"`;

  const chapeu = (k, av) => `<g transform="translate(0 ${n(-72 - D.AV.subida(av) * D.K)}) scale(${D.K})">${D[k + 'Dele']()}</g>`;
  /** O rosto redondo de uma pessoa, com o chapéu do cargo se tiver. */
  const rosto = (id, q, x, y, r, { cargo = '', apagado = false } = {}) => `<g transform="translate(${x} ${y})" opacity="${apagado ? .38 : 1}"><clipPath id="r${id}"><path d="M${-r * 1.5} ${-r * 2.2}H${r * 1.5}V0A${r * 1.5} ${r} 0 0 1 ${r} 0A${r} ${r} 0 0 1 ${-r} 0A${r} ${r} 0 0 1 ${-r * 1.5} 0Z"/></clipPath><circle r="${r}" fill="${TRAJES[q.traje].cor}"/><g clip-path="url(#r${id})"><g transform="scale(${n(r / 25)}) translate(0 77)">${D.avatar(q.avatar, q.traje, { chapeu: !!cargo })}${cargo ? chapeu(cargo, q.avatar) : ''}</g></g><path d="M${-r} 0A${r} ${r} 0 0 0 ${r} 0" fill="none" stroke="${CREME}" stroke-width="2.600"/></g>`;

  /** O verso de uma ordem ou de um voto fechado. */
  const verso = (w, h, planeta = 1) => `<rect x="${n(-w / 2)}" y="${n(-h / 2 + 7)}" width="${w}" height="${h}" rx="${n(w * .16)}" fill="#07051A" opacity=".45"/><rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${w}" height="${h}" rx="${n(w * .16)}" fill="#FFF8EA"/><rect x="${n(-w * .43)}" y="${n(-h / 2 + w * .07)}" width="${n(w * .86)}" height="${n(h - w * .14)}" rx="${n(w * .11)}" fill="#5B45B8"/><g transform="translate(0 ${n(-h * .08)}) scale(${n(w / 184 * planeta)})" fill="none" stroke="#fff" stroke-width="9" opacity=".85"><circle r="38"/><ellipse rx="66" ry="21" transform="rotate(-23)"/></g>`;

  // ---------------------------------------------------------------- o papel, por baixo do zíper
  const W = 390, H = 700, CX = W / 2, TOPO = 118, FUNDO = 566;
  /** Meia largura da abertura na altura y, com o cursor do zíper em p. */
  function vao(y, p, a) { const c = mis(TOPO, p, .4), up = 1 - ((c - y) / (c - TOPO + 210)) ** 2, dn = 1 - Math.abs((y - c) / (p - c + .01)) ** 3.4; return 158 * Math.min(1, a * 1.7) * Math.sqrt(Math.max(0, y < c ? up : dn)); }
  function pano(a, FIM = FUNDO) {
    const p = mis(TOPO + 34, FIM, a), l = []; for (let i = 0; i <= 46; i++) { const k = i / 46, y = TOPO - 6 + (p - TOPO + 6) * (1 - (1 - k) ** 1.7); l.push([vao(y, p, a), y]); } l[l.length - 1][0] = 0;
    const dir = l.map(([w, y], i) => `${i ? 'L' : 'M'}${n(CX + w)} ${n(y)}`).join(''), esq = [...l].reverse().map(([w, y]) => `L${n(CX - w)} ${n(y)}`).join('');
    let dentes = '', ac = 0; for (let i = 1; i < l.length; i++) { const [w0, y0] = l[i - 1], [w1, y1] = l[i], d = Math.hypot(w1 - w0, y1 - y0), g = Math.atan2(y1 - y0, w1 - w0) * 180 / Math.PI; for (let q = 16.500 - ac; q <= d; q += 16.500) { const k = q / d, w = mis(w0, w1, k), y = mis(y0, y1, k); if (y < p - 14) dentes += `<rect x="-4.500" y="-9" width="9" height="17" rx="3" transform="translate(${n(CX + w)} ${n(y)}) rotate(${n(g)})"/><rect x="-4.500" y="-9" width="9" height="17" rx="3" transform="translate(${n(CX - w)} ${n(y)}) rotate(${n(180 - g)})"/>`; } ac = (ac + d) % 16.500; }
    let fech = ''; for (let y = p + 40; y < H + 500; y += 17) fech += `<rect x="${CX - 13}" y="${n(y)}" width="15" height="8" rx="3"/><rect x="${CX - 2}" y="${n(y + 8.500)}" width="15" height="8" rx="3"/>`;
    const costura = Array.from({ length: 14 }, (_, i) => `<path d="M-900 ${150 + i * 74}Q${CX} ${202 + i * 74} 1290 ${150 + i * 74}" stroke="#A391F2" stroke-width="1.700" stroke-dasharray="7 7" opacity=".34" fill="none"/>`).join('');
    return `<defs><linearGradient id="cPano" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4A379E"/><stop offset=".28" stop-color="#6F59D2"/><stop offset=".5" stop-color="#4A379E"/><stop offset=".72" stop-color="#6F59D2"/><stop offset="1" stop-color="#4A379E"/></linearGradient><clipPath id="cTec"><rect x="-900" y="${TOPO}" width="2200" height="1400"/></clipPath></defs>
      <g clip-path="url(#cTec)"><path fill-rule="evenodd" d="M-900 ${TOPO}H1300V1400H-900Z${dir}${esq}Z" fill="url(#cPano)"/><g style="mix-blend-mode:normal">${costura.replace(/<path/g, '<path clip-path="url(#cFora)"')}</g><clipPath id="cFora"><path clip-rule="evenodd" d="M-900 ${TOPO}H1300V1400H-900Z${dir}${esq}Z"/></clipPath>
      <g clip-path="url(#cFora)"><path d="${dir}${esq}" fill="none" stroke="#33237C" stroke-width="42"/><path d="M${CX - 21} ${n(p - 8)}H${CX + 21}V1400H${CX - 21}Z" fill="#33237C"/></g><g fill="#F7D27A">${dentes}${fech}</g></g>
      <g data-ziper="1" role="button" tabindex="0" aria-label="Zíper: segure para ver o seu papel" style="cursor:grab" transform="translate(${CX} ${n(p - 8)})"><rect x="-70" y="-40" width="140" height="190" fill="#000" opacity="0"/><path d="M-25 0H25L20 36H-20Z" fill="#F7D27A" stroke="${TINTA}" stroke-width="4" stroke-linejoin="round"/><path d="M-13 36H13L21 104Q0 124 -21 104Z" fill="#F7D27A" stroke="${TINTA}" stroke-width="4" stroke-linejoin="round"/><path d="M-13 6H9" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/><ellipse cy="91" rx="8.500" ry="10" fill="${TINTA}"/></g>`;
  }
  const QUAL = { crew: 'tripulante', reptile: 'reptiliano', chief: 'lider' };
  /**
   * O que a pessoa lê quando abre. Os três papéis têm o mesmo tanto de linhas: de longe, nem o tamanho do texto conta quem é.
   * sabe: { chefe, outros, aliado, exames }
   */
  function dizPapel(role, sabe = {}) {
    const ex = (sabe.exames || []).map((x) => `Exame de ${x.nome}: ${x.frio ? 'sangue frio' : 'sangue quente'}`);
    if (role === 'crew') return { nome: N.tripulante, sub: `Sangue quente, da ${N.tripulacao}`, mais: ['Você não sabe quem é quem.', 'Descubra em quem confiar.', ...ex] };
    if (role === 'reptile') return { nome: N.reptiliano, sub: 'Sangue frio, disfarçado', mais: [`${N.lider}: ${sabe.chefe}`, sabe.outros && sabe.outros.length ? `Com você: ${sabe.outros.join(' e ')}` : `Só você e ${sabe.chefe}.`, ...ex] };
    return { nome: N.lider, sub: `Chefe dos ${N.reptilianos}`, mais: [...(sabe.aliado ? [`Com você: ${sabe.aliado}`, 'Vocês dois se conhecem.'] : ['Eles sabem quem você é.', 'Você não sabe quem eles são.']), ...ex] };
  }
  /** a: 0 fechado, 1 aberto. Tudo em lilás, igual para os três papéis: de longe, ninguém lê pela cor. */
  function papel(w, h, { a = 0, role = 'crew', avatar = {}, traje = 'vermelho', sabe = {} } = {}) {
    const largo = w / h > 1.05, fim = largo ? 500 : FUNDO, E = largo ? espaco(w, h, 740, 500) : espaco(w, h, W, 566), qual = QUAL[role], { nome, sub, mais } = dizPapel(role, sabe), vis = lim(a * 3), x0 = largo ? -Math.max(0, (E.W - 740) / 2) - 10 : -(E.W - W) / 2;
    const px = W + 18, larg = 330;
    const texto = largo ? `<g><rect x="${px - 16}" y="${TOPO + 96}" width="${larg + 22}" height="${150 + mais.length * 27}" rx="26" fill="#120C2E"/>${t(px + 6, TOPO + 150, nome, 34, { f: T, w: 800, cabe: larg })}${t(px + 6, TOPO + 180, sub, 20, { w: 600, c: LILAS, cabe: larg })}${linhas(px + 6, TOPO + 222, mais, 20, 27, { w: 800, cabe: larg })}</g>`
      : `${t(CX, 420, nome, qual === 'lider' ? 31 : 28, { f: T, w: 800, a: 'middle' })}${t(CX, 443, sub, 16, { a: 'middle', w: 600, c: LILAS })}${mais.map((m, i) => { const muitas = mais.length > 3, y = 469 + i * (muitas ? 17.500 : 22); return t(CX, y, m, muitas ? 15 : 16.500, { a: 'middle', w: 800, cabe: 2 * vao(y + 4, fim, 1) - 46 }); }).join('')}`;
    return fecha(E, `<defs><filter id="cHolo" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix values=".25 .5 .12 0 .06  .21 .43 .1 0 .03  .2 .42 .14 0 .24  0 0 0 1 0"/></filter><linearGradient id="cSome" x1="0" y1="0" x2="0" y2="1"><stop offset="${largo ? .8 : .5}" stop-color="#120C2E" stop-opacity="0"/><stop offset="${largo ? 1 : .69}" stop-color="#120C2E"/></linearGradient><clipPath id="cPapel"><rect y="${TOPO}" width="${W}" height="600"/></clipPath></defs>
      <rect x="-900" y="${TOPO}" width="2200" height="1400" fill="#120C2E"/><g data-dentro="1" opacity="${n(vis)}"><g clip-path="url(#cPapel)"><g filter="url(#cHolo)"><g transform="translate(${qual === 'lider' ? 30 : 24} ${TOPO + (qual === 'lider' ? 14 : 2)}) scale(${qual === 'lider' ? .97 : 1.005})">${D.papel(qual, avatar, traje)}</g></g><rect y="${TOPO}" width="${W}" height="440" fill="url(#cSome)"/><rect y="${TOPO + 438}" width="${W}" height="200" fill="#120C2E"/></g>${largo ? '' : texto}</g>
      <g data-pano="${fim}">${pano(a, fim)}</g>${largo ? `<g data-dentro="1" opacity="${n(vis)}">${texto}</g>` : ''}`, x0, TOPO);
  }
  /** O dedo puxou: muda só a abertura, sem refazer o que está por baixo. */
  function abre(el, a) { const p = el.querySelector('[data-pano]'); if (!p) return; p.innerHTML = pano(a, Number(p.dataset.pano)); el.querySelectorAll('[data-dentro]').forEach((g) => g.setAttribute('opacity', n(lim(a * 3)))); }
  /** Quanto o dedo anda, em unidades, do zíper fechado ao aberto. */
  const CURSO = FUNDO - TOPO - 34;

  // ---------------------------------------------------------------- votar
  function voto(w, h, { capitao, engenheiro, meu = null, pode = true } = {}) {
    const largo = w / h > 1.15, E = largo ? espaco(w, h, 600, 250) : espaco(w, h, 346, 330), { W: L, H: A } = E;
    const pes = (q, cargo, nome, x, y, cabe) => `${rosto('v' + cargo[0] + cargo[1], q, x, y, 34, { cargo })}${t(x + 42, y + 4, curto(q.nome, cabe, 18), 18, { w: 800, cabe })}${t(x + 42, y + 24, nome, largo ? 16 : 14.500, { w: 600, c: LILAS })}`;
    const carta = (x, y, cw, ch, cor, som, dese, nome, v) => { const sel = meu === v, fora = meu !== null && !sel, e = Math.min(cw / 166, ch / 262); return `<g ${toca('vote', nome, `data-yes="${v}"`, sel)} transform="translate(${n(x)} ${n(y - (sel ? 6 : 0))})" opacity="${fora ? .45 : 1}"><rect y="7" width="${n(cw)}" height="${n(ch)}" rx="26" fill="${som}"/><rect width="${n(cw)}" height="${n(ch)}" rx="26" fill="${cor}"/><path d="M28 13H${n(cw - 28)}" stroke="#fff" stroke-width="4.500" stroke-linecap="round" opacity=".35"/><g transform="translate(${n(cw / 2)} ${n(ch * .42)}) scale(${n(Math.max(e, .62))}) translate(-83 -106)"><circle cx="83" cy="106" r="60" fill="#fff" opacity=".18"/><path d="${dese}" stroke="#fff" stroke-width="18" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>${t(cw / 2, ch - 24, nome, 20.500, { f: T, w: 800, a: 'middle', c: '#fff', cabe: cw - 20 })}</g>`; };
    const px = largo ? 226 : 0, py = largo ? 0 : 98, cw = Math.min((L - px - 16) / 2, 230), ch = Math.min(A - py - 14, cw * 1.6), x0 = px + (L - px - cw * 2 - 16) / 2, y0 = py + (A - py - ch) / 2;
    const dupla = largo ? pes(capitao, 'quepe', N.capitao, 40, A / 2 - 30, 140) + pes(engenheiro, 'capacete', N.engenheiro, 40, A / 2 + 68, 140) : pes(capitao, 'quepe', N.capitao, L / 2 - 134, 58, 92) + pes(engenheiro, 'capacete', N.engenheiro, L / 2 + 42, 58, 92);
    const cartas = !pode ? '' : meu === null ? carta(x0, y0, cw, ch, '#23A85C', '#14713F', 'M52 108l23 26 43-52', N.sim, true) + carta(x0 + cw + 16, y0, cw, ch, '#E02B45', '#7E1029', 'M57 80l52 52M109 80l-52 52', N.nao, false)
      : `<g ${toca('unvote', 'Voto guardado. Tocar para trocar')} transform="translate(${n(px + (L - px) / 2)} ${n(py + (A - py) / 2)}) rotate(-3)">${verso(Math.min(170, ch * .7), Math.min(ch - 8, 240))}${t(0, Math.min(ch - 8, 240) * .27, 'Voto guardado', 17, { a: 'middle', w: 800 })}${t(0, Math.min(ch - 8, 240) * .27 + 21, 'Toque para trocar', largo ? 16.500 : 14, { a: 'middle', w: 600, c: '#DAD2F6' })}</g>`;
    return fecha(E, dupla + cartas);
  }

  // ---------------------------------------------------------------- as ordens na mão, e a escotilha para onde uma delas vai
  const CARTA = { motor: () => [D.cartaMotor(), '#17357F', N.motor], estufa: () => [D.cartaEstufa(), '#7E1F47', N.estufa] };
  const frente = (o) => { const [a, f, nome] = CARTA[o](); return `<rect x="4" y="14" width="332" height="476" rx="30" fill="#07051A" opacity=".45"/>${D.carta(a, f)}${t(170, 424, nome, 46, { f: T, w: 800, a: 'middle' })}`; };
  /** Onde ficam as cartas e a escotilha neste espaço. */
  function mesaDeOrdens(w, h, q, escotilha = true) {
    const largo = escotilha && w / h > 1.35, E = largo ? espaco(w, h, 190 + q * 122, 200) : espaco(w, h, Math.max(300, q * 122), escotilha ? 290 : 200), { W: L, H: A } = E;
    const px = largo ? 190 : 0, eh = !largo && escotilha ? Math.min(108, A * .32) : 0, livre = A - eh, passo = Math.min((L - px) / q, 190), s = Math.min((passo - 10) / 340, (livre - 26) / 490);
    return { E, s, eh, y: livre / 2 + 2, x: (i) => px + (L - px) / 2 + (i - (q - 1) / 2) * passo, boca: largo ? { x: 92, y: A / 2, rx: 80, ry: Math.min(84, A * .4) } : { x: L / 2, y: A - eh / 2 - 2, rx: Math.min(128, L * .36), ry: eh / 2 - 8 } };
  }
  /** Onde a carta `i` está: solta (dx, dy) ou indo para a escotilha (`some`, de 0 a 1). */
  function lugarDaCarta(m, i, q, { sel = false, dx = 0, dy = 0, pega = false, some = 0 } = {}) {
    let X = m.x(i) + dx, Y = m.y - (sel ? 10 : 0) + dy, g = (i - (q - 1) / 2) * 3 + dx * .03, s = m.s * (pega ? 1.05 : 1);
    if (some) { const e = lim(some * 1.5); X = mis(X, m.boca.x, e); Y = mis(Y, m.boca.y, e); s *= (1 - some) ** 1.4; g += some * 200; }
    return `translate(${n(X)} ${n(Y)}) rotate(${n(g)}) scale(${Math.max(.001, s).toFixed(4)}) translate(-170 -238)`;
  }
  function ordens(w, h, { cartas = [], sel = -1, pega = -1, dx = 0, dy = 0 } = {}) {
    const m = mesaDeOrdens(w, h, cartas.length), { x: bx, y: by, rx, ry } = m.boca;
    const cart = cartas.map((o, i) => `<g ${toca('pick', `${i + 1}ª ordem: ${N[o]}`, `data-i="${i}"`, sel === i)} transform="${lugarDaCarta(m, i, cartas.length, { sel: sel === i, ...(i === pega && { dx, dy, pega: true }) })}"${sel >= 0 && sel !== i ? ' opacity=".6"' : ''}>${frente(o)}${sel === i ? '<rect x="-9" y="-9" width="358" height="494" rx="38" fill="none" stroke="#fff" stroke-width="13"/>' : ''}</g>`);
    if (pega >= 0) cart.push(cart.splice(pega, 1)[0]);
    return { ...fecha(m.E, `<g transform="translate(${n(bx)} ${n(by)})"><ellipse rx="${n(rx)}" ry="${n(ry)}" fill="#4D4480"/><ellipse rx="${n(rx)}" ry="${n(ry)}" fill="none" stroke="${AMBAR}" stroke-width="8" stroke-dasharray="17 12"/><ellipse rx="${n(rx * .8)}" ry="${n(ry * .74)}" fill="#07051A"/><ellipse data-boca="1" rx="${n(rx * .8)}" ry="${n(ry * .74)}" fill="#7B3AC4" opacity="${pega >= 0 && noAlvo(m, pega, dx, dy) ? .7 : .2}"/>${[[-.5, -.2], [.46, .3], [.2, -.46], [-.2, .44], [.6, -.1]].map(([x, y]) => `<circle cx="${n(x * rx)}" cy="${n(y * ry)}" r="1.900" fill="#fff"/>`).join('')}${t(0, 5, 'Arraste para cá', 15.500, { a: 'middle', w: 800, cabe: rx * 1.5 })}</g>${cart.join('')}`), m };
  }
  /** A carta que o dedo leva já está em cima da escotilha? */
  function noAlvo(m, i, dx, dy) { const { x, y, rx, ry } = m.boca; return Math.abs(m.x(i) + dx - x) < rx + 34 && Math.abs(m.y + dy - y) < ry + 52; }
  /** As três do radar, na ordem em que vão sair. */
  function radar(w, h, { cartas = [] } = {}) {
    const m = mesaDeOrdens(w, h, cartas.length, false);
    return fecha(m.E, cartas.map((o, i) => `<g transform="translate(${n(m.x(i))} ${n(m.y + 8)}) scale(${(m.s * .94).toFixed(3)})${o ? ' translate(-170 -238)' : ''}">${o ? frente(o) : verso(340, 476)}</g><g transform="translate(${n(m.x(i))} ${n(m.y + 8 - m.s * 238)})"><circle r="16" fill="${TINTA}" stroke="${CREME}" stroke-width="2.500"/>${t(0, 5, `${i + 1}ª`, 15, { w: 800, a: 'middle' })}</g>`).join(''));
  }

  // ---------------------------------------------------------------- a turma: para escolher alguém, ou só para ver
  /** gente: [{ id, nome, avatar, traje, cargo, voto, nota, some, papel, porque }]. `acao`: cada um vira um botão. */
  function turma(w, h, { gente = [], acao = '', sel = null, mh = 104 } = {}) {
    let c = 1, melhor = 0; for (let i = 1; i <= gente.length; i++) { const l = Math.ceil(gente.length / i), k = Math.min(w / (i * 98), h / (l * mh)); if (k > melhor + 1e-6) { melhor = k; c = i; } }
    const l = Math.ceil(gente.length / c), E = espaco(w, h, c * 98, l * mh, 1.7), cw = E.W / c, ch = E.H / l, r = Math.min(cw * .27, (ch - 48) * .42, 44);
    return fecha(E, gente.map((p, i) => {
      const lin = Math.floor(i / c), naLinha = lin === l - 1 ? gente.length - lin * c : c, x = E.W / 2 + (i % c - (naLinha - 1) / 2) * cw, y = lin * ch, cy = y + Math.min(ch - 42 - r, ch / 2 + r * .2 - 8), on = sel === p.id, off = !!p.porque;
      const marca = p.voto === true || p.voto === false ? `<g transform="translate(${n(x + r * .86)} ${n(cy + r * .62)})"><circle r="${n(r * .36)}" fill="${p.voto ? '#2FBF6B' : '#F0304A'}" stroke="${TINTA}" stroke-width="2.500"/><path d="${p.voto ? 'M-5 0l3.500 4 6.500 -8' : 'M-4.500 -4.500l9 9M4.500 -4.500l-9 9'}" transform="scale(${n(r / 32)})" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>` : '';
      const cara = p.papel === 'chief' || p.papel === 'reptile' ? fera('t' + i, p, x, cy, r) : rosto('t' + i, p, n(x), n(cy), n(r), { cargo: p.cargo || '', apagado: p.some });
      return `<g ${acao ? toca(acao, p.nome + (p.porque ? `. ${p.porque}` : ''), `data-player="${esc(p.id)}"`, on) : ''}><rect x="${n(x - cw / 2 + 3)}" y="${n(y + 3)}" width="${n(cw - 6)}" height="${n(ch - 6)}" rx="18" fill="#fff" opacity="${acao ? (on ? .2 : off ? .03 : .09) : 0}"/>${on ? `<rect x="${n(x - cw / 2 + 4)}" y="${n(y + 4)}" width="${n(cw - 8)}" height="${n(ch - 8)}" rx="17" fill="none" stroke="${AMBAR}" stroke-width="3"/>` : ''}<g opacity="${off ? .4 : 1}">${cara}${marca}</g>${t(x, cy + r + 19, curto(p.nome, cw - 10, 15.500), 15.500, { a: 'middle', w: 800, cabe: cw - 10, o: p.some ? .6 : 1 })}${p.nota ? t(x, cy + r + 35, p.nota, 13.600, { a: 'middle', w: 700, c: p.papel && p.papel !== 'crew' ? '#B7F07A' : LILAS, cabe: cw - 8 }) : ''}</g>`;
    }).join(''));
  }
  /** O rosto de verdade, no fim da partida. */
  const fera = (id, q, x, y, r) => `<g transform="translate(${n(x)} ${n(y)})"><clipPath id="r${id}"><path d="M${n(-r * 1.6)} ${n(-r * 2.2)}H${n(r * 1.6)}V0A${n(r * 1.6)} ${n(r)} 0 0 1 ${n(r)} 0A${n(r)} ${n(r)} 0 0 1 ${n(-r)} 0A${n(r * 1.6)} ${n(r)} 0 0 1 ${n(-r * 1.6)} 0Z"/></clipPath><circle r="${n(r)}" fill="${TRAJES[q.traje].cor}"/><g clip-path="url(#r${id})"><g transform="translate(0 ${n(r * .16)}) scale(${n(r / 112)})">${q.papel === 'chief' ? `<g transform="scale(.86)">${D.basilisco()}</g>` : D.cabeca(q.avatar, { limpa: true }) + D.abertura()}</g></g><path d="M${n(-r)} 0A${n(r)} ${n(r)} 0 0 0 ${n(r)} 0" fill="none" stroke="${CREME}" stroke-width="2.600"/></g>`;

  // ---------------------------------------------------------------- o resultado do exame, o botão vermelho e quem foi pro espaço
  /** Lilás para os dois resultados: de longe, a cor não conta nada. */
  function exame(w, h, { pessoa, frio } = {}) {
    const largo = w / h > 1.4, E = largo ? espaco(w, h, 560, 210) : espaco(w, h, 320, 320), { W: L, H: A } = E, cx = largo ? 140 : L / 2, cy = largo ? A / 2 + 6 : A * .36, tx = largo ? 270 : L / 2, a = largo ? 'start' : 'middle', ty = largo ? A / 2 - 22 : A * .36 + 122;
    const frasco = `<g transform="translate(66 20) rotate(12)"><path d="M-17 -54H17V34A17 17 0 0 1 -17 34Z" fill="#EAF6FF" opacity=".95"/><path d="M-12.500 -14H12.500V33A12.500 12.500 0 0 1 -12.500 33Z" fill="#B28BFF"/><rect x="-22" y="-64" width="44" height="14" rx="5" fill="${CREME}"/><path d="M-9 -40V20" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>`;
    return fecha(E, `<g transform="translate(${n(cx)} ${n(cy)})"><circle r="92" fill="#B28BFF" opacity=".14"/><g transform="translate(-28 0)">${rosto('ex', pessoa, 0, 12, 54)}</g>${frasco}</g>${t(tx, ty, `Sangue ${frio ? 'frio' : 'quente'}`, 27, { f: T, w: 800, a, cabe: largo ? L - 280 : L - 20 })}${t(tx, ty + 30, frio ? `${pessoa.nome} está com os ${N.reptilianos}.` : `${pessoa.nome} é da ${N.tripulacao}.`, 18, { a, cabe: largo ? L - 280 : L - 20 })}`);
  }
  function botao(w, h) {
    const E = espaco(w, h, 300, 230), { W: L, H: A } = E;
    return fecha(E, `<g transform="translate(${n(L / 2)} ${n(A / 2 + 62)}) scale(2.500)"><ellipse cy="2" rx="62" ry="44" fill="#FF3C50" opacity=".12"/><path d="M-34 24l7 -36h54l7 36Z" fill="url(#metalh)"/><path d="M-30 12h60" stroke="${AMBAR}" stroke-width="6" stroke-dasharray="8 6"/><rect x="-36" y="-21" width="72" height="11" rx="5" fill="#fff"/><ellipse cy="-22" rx="26" ry="8" fill="#8E1631"/><g transform="translate(0 -22)">${D.tampa()}</g></g>`);
  }
  function noEspaco(w, h, { pessoa } = {}) {
    const E = espaco(w, h, 300, 260), { W: L, H: A } = E, r = D.rng(5);
    return fecha(E, `${Array.from({ length: 40 }, () => `<circle cx="${n(r() * L)}" cy="${n(r() * A)}" r="${n(.6 + r() * 1.4)}" fill="#fff" opacity="${n(.3 + r() * .6)}"/>`).join('')}<g transform="translate(${n(L * .74)} ${n(A * .2)})">${D.planeta(26)}</g><g transform="translate(${n(L / 2)} ${n(A / 2)}) rotate(-24) scale(1.700) translate(0 48)">${D.avatar(pessoa.avatar, pessoa.traje, { olho: 'susto', boca: 'o', bracoE: 118, bracoD: -112 })}</g>`);
  }

  const api = { papel, voto, ordens, noAlvo, radar, turma, exame, botao, noEspaco, rosto, dizPapel, abre, lugarDaCarta, CURSO };
  if (NODE) module.exports = api;
  else root.Celular = api;
})(typeof window !== 'undefined' ? window : globalThis);
