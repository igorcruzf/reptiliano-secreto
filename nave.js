// A nave viva: a peça que fica na tela do meio da mesa. Desenha tudo num canvas, a partir do que a mesa inteira pode ver.
//
//   const nave = Nave.criar({ tela: (w, h) => canvas, imagem: (svg, w, h) => Promise<imagem> });
//   await nave.preparar(escala);
//   nave.mudar(estado, agora);          // compara com o de antes e agenda as cenas
//   nave.quadro(ctx, largura, altura, agora);
//
// O estado nunca traz papel, ordem nem resultado de exame: nada aqui tem como entregar um segredo. O passeio dos avatares é
// sorteado, igual para todo mundo.
(function (root) {
  'use strict';
  const D = typeof module !== 'undefined' && module.exports ? require('./desenho.js') : root.Desenho;
  const N = typeof module !== 'undefined' && module.exports ? require('./nomes.js') : root.NOMES;
  const { G, COR, TRAJES, SALA, K } = D;
  const { G2, LIMA, CREME, TINTA, CORAL, AMBAR, CIANO } = COR;
  const MW = 1300, MH = 800;
  const TITULO = 'Unbounded, sans-serif', TEXTO = 'Figtree, sans-serif';
  const VERDE = '#2FBF6B', VERMELHO = '#F0304A';

  // ---------------------------------------------------------------- contas
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mis = (a, b, t) => a + (b - a) * t;
  const fase = (t, a, b) => lim((t - a) / (b - a));
  const suave = (t) => t * t * (3 - 2 * t);
  const sai = (t) => 1 - (1 - t) ** 3;
  const entra = (t) => t * t * t;
  const salta = (t) => { const c = 1.9; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
  const mola = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 3.4) * Math.exp(-5.2 * t);
  const ruido = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
  const treme = (t, q = 1) => { const i = Math.floor(t * q), f = t * q - i; return mis(ruido(i), ruido(i + 1), suave(f)); };

  function criar({ tela, imagem, sorte = Math.random }) {
    const img = {}; // nome -> { i, w, h, ox, oy }
    let S = 2; // pontos de imagem por unidade do mundo

    // -------------------------------------------------------------- as peças viram imagem uma vez só
    async function peca(nome, w, h, corpo, ox = 0, oy = 0, k = 1) {
      img[nome] = { i: await imagem(D.svg(w, h, `<g transform="translate(${ox} ${oy})">${corpo}</g>`), Math.ceil(w * S * k), Math.ceil(h * S * k)), w, h, ox, oy };
    }
    async function preparar(escala = 2, tiposSala = ['quarto', 'cozinha', 'exame', 'radar', 'troca', 'espaco', 'botao']) {
      S = escala;
      const l = [peca('casco', MW, MH, D.casco(), 0, 0, .8), peca('moldura', MW, MH, D.moldura(), 0, 0, .8), peca('painel', 260, 260, D.painelFrente(), -1000, -180), peca('cabine0', 260, 260, D.cabine(false), -1000, -180), peca('cabine1', 260, 260, D.cabine(true), -1000, -180),
        peca('motor0', 100, 80, D.motor(false), 4, 40), peca('motor1', 100, 80, D.motor(true), 4, 40), peca('quepe', 60, 44, `<g transform="scale(${K})">${D.quepeDele()}</g>`, 30, 38, 1.6), peca('capacete', 60, 44, `<g transform="scale(${K})">${D.capaceteDele()}</g>`, 30, 38, 1.6), peca('cMotor', 340, 476, D.carta(D.cartaMotor(), '#17357F'), 0, 0, .55), peca('cEstufa', 340, 476, D.carta(D.cartaEstufa(), '#7E1F47'), 0, 0, .55), peca('tampa', 60, 40, D.tampa(), 30, 30, 1.6), peca('mesaCom', 90, 64, D.mesaComando(), 45, 22, 1.5)];
      for (const t of tiposSala) l.push(peca('f_' + t, SALA.w, SALA.h, D.sala(t, false), 0, 0, 1.3), peca('q_' + t, SALA.w, SALA.h, D.sala(t, true), 0, 0, 1.3));
      for (const [k, [w, h, ox, oy, f]] of Object.entries(D.MATO)) l.push(peca('m_' + k, w, h, f(), ox, oy, 1.2));
      await Promise.all(l);
    }
    const feitos = {};
    let nf = 0;
    /** As partes do corpo de uma pessoa, feitas quando ela entra na sala. Devolve o nome curto das imagens dela. */
    function vestir(p) {
      const chave = JSON.stringify([p.avatar, p.traje]); if (feitos[chave]) return feitos[chave];
      const f = (feitos[chave] = { i: 'v' + ++nf, alto: D.alto(p.avatar), sobe: D.AV.subida(p.avatar) * K, ...D.medida(p.avatar) }), i = f.i, r = D.vestido(p.avatar, p.traje);
      const c = (nome, op) => peca(nome + i, 80, 100, `<g transform="scale(${K})">${D.cabeca(p.avatar, op)}</g>`, 40, 54, 1.5);
      // c: rosto normal, p: piscando, s: susto. Com k na frente, a cabeça que cabe debaixo do quepe ou do capacete.
      f.pronto = Promise.all([c('c', {}), c('p', { olho: 'fechado' }), c('s', { olho: 'susto', boca: 'o' }), c('kc', { chapeu: true }), c('kp', { chapeu: true, olho: 'fechado' }), c('ks', { chapeu: true, olho: 'susto', boca: 'o' }),
        peca('t' + i, 64, 44, r.tronco, 32, 60, 1.5), peca('b' + i, 18, 36, r.braco, 9, 7, 1.5), peca('l' + i, 40, 34, r.perna, 16, 8, 1.5)]);
      return f;
    }
    /** O rosto de verdade de quem é Reptiliano: a pele abre no meio, e o Basilisco tira tudo. Só existe depois que a partida acaba. */
    function revela(p) {
      const f = vestir(p), nome = 'r' + f.i; if (img[nome] || f.revelando) return; f.revelando = true;
      peca(nome, 80, 100, `<g transform="scale(${K * (p.papel === 'lider' ? .92 : 1)})">${p.papel === 'lider' ? D.basilisco() : D.cabeca(p.avatar, { limpa: true }) + D.abertura()}</g>`, 40, 54, 1.5);
    }
    const poe = (c, nome, x = 0, y = 0, esc = 1) => { const p = img[nome]; if (p) c.drawImage(p.i, x - p.ox * esc, y - p.oy * esc, p.w * esc, p.h * esc); };

    // -------------------------------------------------------------- o fundo
    let fundo = null, fw = 0, fh = 0;
    const estrelas = Array.from({ length: 170 }, () => ({ x: sorte(), y: sorte(), z: .25 + sorte() ** 2 * .9, r: .5 + sorte() * 1.2, c: sorte() < .18 ? '#FFD9A0' : sorte() < .2 ? '#A8E8FF' : '#fff', f: sorte() * 9 }));
    function ceu(W, H) {
      if (fundo && fw === W && fh === H) return fundo;
      const q = Math.min(1, 900 / Math.max(W, H)); // borrado mesmo: pode ser pequeno
      const c = tela(Math.ceil(W * q), Math.ceil(H * q)), x = c.getContext('2d'); const w = c.width, h = c.height;
      const g = x.createLinearGradient(0, 0, w * .35, h); g.addColorStop(0, '#0A0928'); g.addColorStop(.5, '#1B1250'); g.addColorStop(1, '#3D175C'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (const [cx, cy, r, cor] of [[.14, .92, .42, '178,58,140'], [.68, .06, .46, '37,131,184'], [1, .78, .4, '123,58,196'], [.42, .5, .36, '70,60,190'], [.02, .2, .28, '90,40,150']]) { const R = r * Math.max(w, h), rg = x.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, R); rg.addColorStop(0, `rgba(${cor},.42)`); rg.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = rg; x.fillRect(0, 0, w, h); }
      fw = W; fh = H; return (fundo = c);
    }
    function brilho(c, x, y, r, cor, o = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${cor},${o})`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

    // -------------------------------------------------------------- o que está acontecendo
    let E = null, agora = 0, antes = null; // estado, relógio
    let cena = null; // { tipo, t0, ... } uma por vez; as outras esperam
    const fila = [];
    const salas = Array.from({ length: 6 }, () => ({ q: false, t: -1e9 }));
    const mot = Array.from({ length: 5 }, () => ({ on: false, t: -1e9 }));
    const cam = { x: MW / 2, y: MH / 2, z: 1 }, alvo = { x: MW / 2, y: MH / 2, z: 1 };
    let anda = 0, vel = 0, chega = 0, aperto = 0; // caminho andado, velocidade, quanto da viagem já foi, quanto falta para o motim
    let px = 0, mao = false, curta = false; // px: quantos pixels do canvas vale 1 px da tela. mao: no celular de uma pessoa. curta: sem lugar para a fila de rostos
    let calmo = false; // quem pede menos animação: sem câmera viajando, sem tremor, estrelas devagar
    const PASSO = [0, .9, 2, 3.6, 5.6, 8]; // sem Motor, parada; cada Motor aceso anda mais
    const vistas = [[1.3, .20, 0], [2.05, .82, 1], [2.75, .12, 2], [3.5, .7, 0], [4.2, .88, 2]]; // o que passa ao longe: quando, altura, qual
    const gente = new Map(); // id -> boneco
    const particulas = [];
    const solta = (p) => { if (particulas.length < 260) particulas.push({ vx: 0, vy: 0, g: 0, vida: 1000, r: 3, cor: '255,255,255', t: agora, ...p }); };

    // -------------------------------------------------------------- bonecos
    const xSala = (k) => G.X0 + k * G.SALA;
    const chao = (d) => d ? G.CHAO2 : G.CHAO1;
    const perto = (x) => G.TUBO.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
    /** O trecho de tubo que a pessoa está fazendo agora, se ela está entre os dois andares. */
    const noTubo = (b) => (b.tubo > 0 && b.fila[0] && b.fila[0].a === 'tubo' ? b.fila[0] : null);
    const tempoTubo = (pressa) => 900 / Math.max(1, pressa * .7);
    /** Caminho até (x, andar): anda, sobe ou desce flutuando pelo tubo, anda. Quem está no tubo parte do andar em que vai chegar. */
    function rota(b, x, d) { const l = [], no = noTubo(b); if ((no ? no.d : b.d) !== d) { const tb = Math.abs(perto(b.x) - b.x) + Math.abs(perto(b.x) - x) <= 760 ? perto(b.x) : perto(x); l.push({ a: 'vai', x: tb }, { a: 'tubo', d }); } l.push({ a: 'vai', x }); return l; }
    /** Dá uma fila nova de passos. Quem está no tubo termina esse trecho antes: largar no meio deixava a pessoa parada entre os andares. */
    const manda = (b, l, pressa = 1) => { const no = noTubo(b); if (no) no.t0 = agora - b.tubo * tempoTubo(pressa); b.assento = null; b.fila = no ? [no, ...l] : l; b.pressa = pressa; b.pose = null; b.posto = null; b.tPasso = agora; };
    const vao = (b, x, d) => { let v = 200; gente.forEach((o) => { if (o !== b && !o.fora && o.posto === null && (o.vaiD ?? o.d) === d) v = Math.min(v, Math.abs((o.vaiX ?? o.x) - x)); }); return v; };
    let zona = null; // a sala em que uma cena está acontecendo: quem não faz parte não passa por ela
    const naZona = (x) => zona && x > zona[0] && x < zona[1];
    const cruza = (b, x, d) => { if (!zona) return false; const seg = (a, z) => Math.min(a, z) < zona[1] && Math.max(a, z) > zona[0]; if (b.d === 0 && d === 0) return seg(b.x, x) && !(naZona(b.x) && !naZona(x)); if (b.d === 0) return seg(b.x, rota(b, x, d)[0].x) && !naZona(b.x); if (d === 0) return seg(rota(b, x, d)[0].x, x); return false; };
    /** Abre espaço para uma cena: quem está na sala sai pelo lado mais perto, e quem ia passar por ela espera. */
    const abreEspaco = (x, menos) => {
      zona = [x - 26, x + 166]; const E0 = G.X0 + 20, D0 = 1046, temEsq = zona[0] > E0 + 12;
      gente.forEach((b, id) => {
        if (menos.includes(id) || b.fora) return;
        if (!b.d && !b.tubo && naZona(b.x)) { const esq = temEsq && b.x < x + 70; b.vaiX = esq ? Math.max(E0, zona[0] - 12 - sorte() * 50) : Math.min(D0, zona[1] + 12 + sorte() * 50); b.vaiD = 0; return manda(b, [{ a: 'vai', x: b.vaiX }, { a: 'vira', l: esq ? 1 : -1 }, { a: 'espera', ms: 5000 }], 2.4); }
        let px = b.x, d = b.d; for (let i = 0; i < b.fila.length; i++) { const a = b.fila[i]; if (a.a === 'tubo') d = a.d; if (a.a !== 'vai') continue; if (!d && Math.min(px, a.x) < zona[1] && Math.max(px, a.x) > zona[0]) { b.fila.length = i; b.fila.push({ a: 'espera', ms: 4500 }); b.vaiX = px; b.vaiD = d; break; } px = a.x; }
      });
    };
    function passeia(b) {
      const r = sorte(), vago = (k) => ![...gente.values()].some((o) => o !== b && o.fila.some((a) => a.k === k));
      if (r > .8 && vago('piloto') && !cruza(b, G.PILOTO, 0)) { b.vaiX = G.PILOTO; b.vaiD = 0; return manda(b, [...rota(b, G.PILOTO, 0), { a: 'senta', k: 'piloto', y: 389, ms: 8000 + sorte() * 7000 }], 1.6); }
      { const k = tipos.indexOf('exame'), x = k < 0 ? 0 : xSala(k) + 70; if (r > .73 && r <= .8 && x && vago('maca') && !cruza(b, x, 0)) { b.vaiX = x; b.vaiD = 0; return manda(b, [...rota(b, x, 0), { a: 'senta', k: 'maca', y: 389, ms: 4000 + sorte() * 4000 }], 1.2); } }
      if (r < .3) return manda(b, [{ a: 'espera', ms: 1400 + sorte() * 3200 }]);
      if (r < .44) return manda(b, [{ a: 'pose', p: ['acena', 'pula', 'olha', 'estica'][Math.floor(sorte() * 4)], ms: 1500 }]);
      let bom = null, nota = -1; // entre alguns lugares sorteados, o mais vazio
      for (let i = 0; i < 9; i++) { const d = sorte() < .38 ? 1 : 0, x = G.X0 + 26 + sorte() * (G.SALA * 5 - 52); if (cruza(b, x, d)) continue; const v = vao(b, x, d); if (v > nota) { nota = v; bom = [x, d]; } }
      if (!bom) return manda(b, [{ a: 'espera', ms: 1200 }]);
      b.vaiX = bom[0]; b.vaiD = bom[1]; manda(b, [...rota(b, ...bom), { a: 'espera', ms: 1500 + sorte() * 3600 }], .8 + sorte() * .5);
    }
    function novo(p) { let x = 0, d = 0, nota = -1; for (let i = 0; i < 12; i++) { const X = G.X0 + 30 + sorte() * 640, Y = sorte() < .4 ? 1 : 0, v = vao(null, X, Y); if (v > nota) { nota = v; x = X; d = Y; } } return { id: p.id, f: vestir(p), traje: p.traje, x, d, y: 0, lado: sorte() < .5 ? -1 : 1, fila: [], pressa: 1, pose: null, tPose: 0, passo: sorte() * 6, andando: 0, faixa: sorte(), pisca: sorte() * 4000, posto: null, fora: null, tubo: 0, tEntrou: agora, tVoto: 0, tVira: 0 }; }
    function moveBoneco(b, dt) {
      const a = b.fila[0]; let quer = 0;
      if (b.fora) return;
      if (a) {
        if (a.a === 'vai') { const dx = a.x - b.x, v = 62 * b.pressa * dt / 1000; if (Math.abs(dx) <= v) { b.x = a.x; b.fila.shift(); b.tPasso = agora; } else { b.x += Math.sign(dx) * v; b.lado = Math.sign(dx); quer = 1; b.passo += dt / 1000 * (4.6 + 4.2 * b.pressa); } }
        else if (a.a === 'tubo') { if (a.t0 === undefined) { a.t0 = agora; a.de = b.d; } const t = fase(agora, a.t0, a.t0 + tempoTubo(b.pressa)); b.tubo = t; b.y = (chao(a.d) - chao(a.de)) * suave(t); if (t >= 1) { b.d = a.d; b.y = 0; b.tubo = 0; b.fila.shift(); b.tPasso = agora; } }
        else if (a.a === 'espera') { if (agora - b.tPasso > a.ms || b.livre && agora - b.tPasso > 500 && [...gente.values()].some((o) => o !== b && !o.fora && o.d === b.d && o.andando < .1 && b.andando < .1 && o.faixa < b.faixa && Math.abs(o.x - b.x) < 36)) { b.fila.shift(); b.tPasso = agora; } }
        else if (a.a === 'pose') { if (b.pose !== a.p) { b.pose = a.p; b.tPose = agora; } if (agora - b.tPose > a.ms) { b.pose = null; b.fila.shift(); b.tPasso = agora; } }
        else if (a.a === 'senta') { if (!b.assento) { b.assento = a; b.lado = 1; b.tPose = agora; } if (agora - b.tPose > a.ms) { b.assento = null; b.fila.shift(); b.tPasso = agora; } }
        else if (a.a === 'vira') { b.lado = a.l; b.fila.shift(); }
        else if (a.a === 'faz') { a.f(b); b.fila.shift(); b.tPasso = agora; }
      } else if (b.livre) passeia(b);
      b.andando += (quer - b.andando) * lim(dt / 110);
    }
    /** Um avatar em pé em (0,0). Cabeça, tronco, braços e pernas são imagens; o gesto é só ângulo. */
    function boneco(c, b, op = {}) {
      const i = b.f.i, w = b.andando, s = Math.sin(b.passo), t = agora + b.pisca * 3, tV = agora;
      const pose = op.pose || b.pose, tp = agora - b.tPose;
      let y = -Math.abs(Math.cos(b.passo)) * 2.6 * w, resp = Math.sin(t / 620) * .7 * (1 - w), giro = s * .03 * w, bE = 10 + s * -34 * w, bD = -10 + s * 34 * w, pE = s * 30 * w, pD = -s * 30 * w, cab = Math.sin(t / 900) * 1.6 * (1 - w), rosto = 'c', cy = 0;
      if (pose === 'maca' || b.assento) { pE = -78; pD = -70; bE = -42; bD = -52; }
      if (pose === 'maca') { bE = 6; bD = -14; }
      if (b.assento && b.assento.k === 'piloto') { bE = -62 + Math.sin(t / 520) * 9; bD = -74 + Math.sin(t / 520 + 1) * 12; cab += Math.sin(t / 1300) * 3; } else if (b.assento) { pE = -72 + Math.sin(t / 260) * 9; pD = -66 - Math.sin(t / 260) * 9; }
      if (pose === 'protesta') { const q = Math.abs(Math.sin(tp / 150 + b.pisca)); bD = -165 + q * 34; bE = 150 - (1 - q) * 30; y -= q * 7; rosto = 's'; }
      if (pose === 'acena') bD = -150 + Math.sin(tp / 90) * 18;
      if (pose === 'pula') { const q = Math.abs(Math.sin(lim(tp / 1500) * Math.PI * 3)); y -= q * 15; bE = 10 + q * 120; bD = -10 - q * 120; }
      if (pose === 'olha') { cab = Math.sin(tp / 300) * 7; }
      if (pose === 'estica') { const q = Math.sin(lim(tp / 1500) * Math.PI); bE = 10 + q * 150; bD = -10 - q * 150; y -= q * 2; if (q > .4) rosto = 'p'; }
      if (pose === 'susto') { rosto = 's'; bE = 60; bD = -60; y -= Math.abs(Math.sin(tp / 90)) * 4 * lim(1 - tp / 900); }
      if (pose === 'ergue') { const q = salta(lim(tp / 320)); bD = mis(-10, -168, q); }
      if (pose === 'aperta') { const q = suave(lim((tp - 100) / 500)), d = suave(lim((tp - 980) / 120)); bD = mis(mis(-10, -132, q), -96, d); cab = d * 4; }
      if (pose === 'aponta') bD = -86 + Math.sin(tp / 160) * 5;
      if (pose === 'voa') { bE = 110 + Math.sin(tV / 95) * 48; bD = -110 + Math.cos(tV / 88) * 48; pE = 30 + Math.sin(tV / 105) * 34; pD = -30 + Math.cos(tV / 98) * 34; }
      if (pose === 'flutua') { bE = 70 + Math.sin(t / 420) * 26; bD = -80 + Math.cos(t / 380) * 26; pE = 16 + Math.sin(t / 500) * 16; pD = -20 + Math.cos(t / 460) * 16; }
      if (b.tubo > 0 && b.tubo < 1) { bE = 130; bD = -130; pE = 10; pD = -10; giro = Math.sin(b.tubo * Math.PI * 2) * .12; }
      if (op.rosto) rosto = op.rosto;
      else if (rosto === 'c' && (agora + b.pisca) % 3900 < 130) rosto = 'p';
      const gr = Math.PI / 180, { bx, pernas, abre } = b.f; // corpo mais largo ou mais fino: onde cada parte se prende
      if (Math.abs(bE) < 75) bE += abre; if (Math.abs(bD) < 75) bD -= abre;
      c.save(); c.scale(b.lado * (op.esc || 1), op.esc || 1); c.translate(0, y); c.rotate(giro);
      const parte = (nome, x, yy, a, vira) => { c.save(); c.translate(x, yy); c.rotate(a * gr); if (vira) c.scale(-1, 1); poe(c, nome); c.restore(); };
      // parado, um pé é o espelho do outro; andando ou sentado, os dois apontam para o mesmo lado
      parte(`l${i}`, -pernas, -20, pE, w < .15 && !b.assento && pose !== 'maca'); parte(`l${i}`, pernas, -20, pD);
      c.save(); c.translate(0, resp * .5); poe(c, `t${i}`); c.restore();
      const braco = (x, a, frente) => { if (Math.abs(a) > 75 === frente) parte(`b${i}`, x, -45 + resp, a); }; // levantado, passa na frente da cabeça
      braco(-bx, bE, false); braco(bx, bD, false);
      c.save(); c.translate(0, -52 + resp); c.rotate(cab * gr); { const r = op.vira > .5 && img['r' + i]; if (op.vira > 0 && op.vira < 1) c.scale(Math.max(.05, Math.abs(Math.cos(op.vira * Math.PI))), 1); poe(c, r ? 'r' + i : `${op.quepe > .5 ? 'k' : ''}${rosto}${i}`, 0, -20 + cy); }
      if (op.quepe) { const q = op.quepe; c.save(); c.globalAlpha *= lim(q * 3); poe(c, op.chapeu || 'quepe', 0, -20 - b.f.sobe - (1 - q) * 30); c.restore(); }
      c.restore();
      if (op.placa) { // a plaquinha do voto acompanha a mão
        const q = salta(lim((agora - b.tPose) / 320)), a = mis(-10, -168, q) * gr; c.save(); c.translate(bx - Math.sin(a) * 24, -45 + Math.cos(a) * 24); c.scale(b.lado, 1); placaVoto(c, op.placa, q, b); c.restore();
      }
      braco(-bx, bE, true); braco(bx, bD, true);
      c.restore();
    }
    function placaVoto(c, p, q, b) {
      const v = p.voto === null ? 0 : fase(agora, b.tVira, b.tVira + 420), sx = Math.abs(Math.cos(v * Math.PI)), aberta = v > .5;
      c.save(); c.scale(q, q); c.rotate(Math.sin(agora / 500 + b.pisca) * .04); c.fillStyle = '#F6EBD3'; c.fillRect(-2.4, -44, 4.8, 58); c.translate(-5, -66); c.scale(1.1, 1.1); c.scale(Math.max(.04, sx) * (1 + .12 * Math.sin(v * Math.PI)), 1 + .12 * Math.sin(v * Math.PI));
      caixa(c, -25, -27, 50, 52, 12); c.fillStyle = '#FFF8EA'; c.fill(); caixa(c, -21.500, -23.500, 43, 45, 9); c.fillStyle = aberta ? (p.voto ? VERDE : VERMELHO) : '#5B45B8'; c.fill();
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 7.5; c.beginPath();
      if (!aberta) { c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.75)'; c.arc(0, -1, 9, 0, 7); c.moveTo(-17, -1); c.ellipse(0, -1, 17, 6, -.4, Math.PI, Math.PI * 3); } else if (p.voto) { c.moveTo(-11, 0); c.lineTo(-3, 8); c.lineTo(12, -10); } else { c.moveTo(-9.500, -10); c.lineTo(9.500, 9); c.moveTo(9.500, -10); c.lineTo(-9.500, 9); }
      c.stroke(); c.restore();
    }
    const caixa = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    function letra(c, s, x, y, t, { cor = CREME, f = TEXTO, p = 700, a = 'left', max = 0, borda = 0, corBorda = 'rgba(15,10,44,.8)' } = {}) { c.font = `${p} ${t}px ${f}`; if (max) { const w = c.measureText(s).width; if (w > max) { t *= max / w; c.font = `${p} ${t}px ${f}`; } } c.textAlign = a; c.textBaseline = 'alphabetic'; if (borda) { c.lineJoin = 'round'; c.lineWidth = borda; c.strokeStyle = corBorda; c.strokeText(s, x, y); } c.fillStyle = cor; c.fillText(s, x, y); return t; }

    // -------------------------------------------------------------- mudou alguma coisa
    const SALAS_DE = (n) => n <= 6 ? ['quarto', 'cozinha', 'radar', 'espaco', 'botao'] : n <= 8 ? ['quarto', 'exame', 'troca', 'espaco', 'botao'] : ['exame', 'exame', 'troca', 'espaco', 'botao'];
    const PODER = { quarto: 'nada', cozinha: 'nada', exame: 'exame', radar: 'radar', troca: 'troca', espaco: 'espaco', botao: 'botao' };
    /** Nestas horas a turma toda fica em fila na sala de votação. */
    const junta = (e) => e.fase === 'votacao' || e.fase === 'revelado' || e.fase === 'fim';
    let tipos = SALAS_DE(7), tFim = 0;
    const P = (id) => E.pessoas.find((p) => p.id === id);
    const nomeDe = (id) => (P(id) || { nome: 'Alguém' }).nome;
    const lugarVoto = (id) => { const l = E.pessoas.filter((p) => !p.fora), k = l.findIndex((p) => p.id === id), w = 672 / l.length; return G.X0 + 14 + w * (k + .5); };
    const livra = (menos = []) => gente.forEach((b, id) => { b.livre = !menos.includes(id) && !b.fora; if (b.livre && !b.fila.length) b.tPasso = agora; });

    function mudar(novoE, t = agora) {
      agora = Math.max(agora, t); const v = E; E = novoE; antes = v;
      tipos = SALAS_DE(E.total || E.pessoas.length);
      if (E.pessoas.some((p) => !p.traje)) { const t = D.trajes(E.pessoas); E.pessoas = E.pessoas.map((p) => ({ ...p, traje: p.traje || t[p.id] })); }
      for (const p of E.pessoas) { const b = gente.get(p.id); if (!b) gente.set(p.id, novo(p)); else { b.f = vestir(p); b.traje = p.traje; } }
      for (const id of [...gente.keys()]) if (!P(id)) gente.delete(id);
      if (!v) { // abriu agora: já aparece como está, sem cena
        salas.forEach((s, k) => { s.q = k < E.estufas; }); mot.forEach((m, k) => { m.on = ORDEM_MOTOR.indexOf(k) < E.motores; }); chega = E.motores; vel = PASSO[E.motores]; aperto = E.motim;
        gente.forEach((b, id) => { if (P(id).fora) vaiPraFora(b, true); });
      } else {
        const c = E.cena, nasce = c && (!v.cena || v.cena.n !== c.n), poe1 = () => fila.push({ ...c, eraMotim: v.motim, dur: DURA[c.tipo] || 3000 }); if (nasce && c.tipo === 'botao') poe1();
        const nova = E.motores > v.motores ? 'motor' : E.estufas > v.estufas ? 'estufa' : null; if (nova && E.revolta) fila.push({ tipo: 'motim', dur: 3600 }); if (nova) fila.push({ tipo: 'ordem', qual: nova, sozinha: !!E.revolta, dur: 3700 });
        for (let k = v.motores; k < E.motores; k++) fila.push({ tipo: 'motor', k: ORDEM_MOTOR[k], dur: 3600 });
        for (let k = v.estufas; k < E.estufas; k++) fila.push({ tipo: 'estufa', k, dur: 5200 });
        if (E.fase === 'capitao' && v.fase !== 'capitao') tMao = 0; if (E.fase === 'engenheiro' && v.fase !== 'engenheiro') tPassa = agora;
        if (nasce && c.tipo !== 'botao') poe1();
      }
      if (E.fase === 'fim' && (!v || v.fase !== 'fim')) {
        tFim = v ? agora + 2600 : agora - 9000; fila.length = 0; cena = null; zona = null;
        gente.forEach((b) => { if (b.fora) { b.fora = null; b.d = 1; b.y = 0; b.x = lugarVoto(b.id); b.tEntrou = agora + 1200; } b.livre = false; });
        for (const p of E.pessoas) if (p.papel && p.papel !== 'tripulante') revela(p);
      }
      if (junta(E)) {
        const chegou = !v || !junta(v) || (E.fase === 'fim' && v.fase !== 'fim');
        for (const p of E.pessoas) { if (p.fora) continue; const b = gente.get(p.id); b.livre = false; if (chegou) manda(b, [...rota(b, lugarVoto(p.id), 1), { a: 'vira', l: 1 }], 4.4); const q = v && v.pessoas.find((o) => o.id === p.id); if (p.votou && !(q && q.votou)) { b.tQuerVoto = agora; } if (E.fase === 'revelado' && (!v || v.fase !== 'revelado')) b.tVira = agora + 500; }
      } else if (v && (junta(v))) gente.forEach((b) => { b.pose = null; b.tQuerVoto = 0; });
      const decide = E.fase === 'capitao' || E.fase === 'engenheiro', fica = decide || [cena, ...fila].some((c) => c && c.tipo === 'ordem' && !c.sozinha), voto = junta(E);
      if (decide) E.cargo.forEach((id, k) => { const b = gente.get(id); if (!b || b.posto === k || b.vai === k) return; b.livre = false; b.vai = k; manda(b, [...rota(b, G.COMANDO[k], 1), { a: 'faz', f: (o) => { o.posto = k; o.vai = null; o.lado = k ? -1 : 1; } }], 4.6); if (!v) { b.fila = []; b.d = 1; b.x = G.COMANDO[k]; b.posto = k; b.vai = null; b.lado = k ? -1 : 1; } });
      if (!voto) gente.forEach((b, id) => { if (!(fica && E.cargo && E.cargo.includes(id)) && !cenaCom(id) && !b.fora) { b.posto = b.vai = null; b.livre = true; } });
    }
    const DURA = { exame: 9200, espaco: 9600, radar: 8000, troca: 7600, botao: 7200 };
    let tMao = 0, tPassa = 0; // quando as cartas chegaram ao Capitão e quando ele passou duas
    const ORDEM_MOTOR = [2, 1, 3, 0, 4];
    /** 0 = quepe, 1 = capacete, -1 = nada. Na troca, o quepe só muda de cabeça quando a cena mostra. */
    function chapeuDe(id) {
      const k = cena && cena.tipo === 'troca' ? cena : fila.find((c) => c.tipo === 'troca');
      if (k) { const t = cena === k && !k.espera ? agora - k.t0 : 0; if (id === k.por) return t < 900 ? 0 : -1; if (id === k.quem) return t > 4100 ? 0 : -1; }
      const voto = junta(E); return (voto && E.dupla ? E.dupla : E.cargo || []).indexOf(id);
    }
    const cenaCom = (id) => [cena, ...fila].some((c) => c && (c.quem === id || c.por === id));
    const vista = { W: 1180, H: 820, u: 1, k0: 1, topo: 92, base: 118, livre: 600 };
    /** A câmera enquadra um pedaço da nave na área que sobra entre os textos, seja qual for o tamanho da tela. */
    const mira = (x, y, w, h) => { alvo.x = x + w / 2; alvo.y = y + h / 2; alvo.z = Math.max(1, Math.min((vista.W - 20 * vista.u) / w, vista.livre / h) / vista.k0); };
    const INTEIRA = [20, 45, MW - 40, MH - 90], miraSala = (k) => mira(xSala(k) - 14, 184, 168, 284), CABINE = [992, 184, 262, 284], COMANDO = [996, 446, 246, 208], SALAO = [226, 440, 772, 204];
    const inteira = () => { alvo.x = MW / 2 - 6; alvo.y = MH / 2 + 6; alvo.z = 1; };

    function comeca(c) {
      cena = c; c.t0 = agora;
      if (c.tipo === 'estufa') { salas[c.k].t = agora + 900; salas[c.k].q = true; const x = c.k < 5 ? xSala(c.k) + 70 : 1120; gente.forEach((b) => { if (!b.fora && !b.assento && b.d === 0 && Math.abs(b.x - x) < 80) manda(b, [{ a: 'pose', p: 'susto', ms: 1600 }]); }); }
      if (c.tipo === 'motim') gente.forEach((b) => { if (!b.fora) manda(b, [{ a: 'espera', ms: sorte() * 350 }, { a: 'pose', p: 'protesta', ms: 3000 }]); });
      if (c.tipo === 'motor') { mot[c.k].t = agora + 1000; mot[c.k].on = true; }
      if (c.tipo === 'exame') { c.sala = Math.max(0, tipos.lastIndexOf('exame', E.estufas - 1)); const x = xSala(c.sala); const a = gente.get(c.por), b = gente.get(c.quem); a.livre = b.livre = false; manda(b, [...rota(b, x + 84, 0), { a: 'vira', l: -1 }], 4.6); manda(a, [...rota(a, x + 24, 0), { a: 'vira', l: 1 }], 4.6); c.espera = [a, b]; abreEspaco(x, [c.por, c.quem]); }
      if (c.tipo === 'radar' || c.tipo === 'troca' || c.tipo === 'botao') {
        c.sala = Math.max(0, tipos.indexOf(c.tipo)); const x = xSala(c.sala), a = gente.get(c.por), b = c.quem ? gente.get(c.quem) : null; c.espera = [a, b].filter(Boolean); c.espera.forEach((o) => { o.livre = false; o.vai = null; });
        manda(a, [...rota(a, x + (c.tipo === 'radar' ? 30 : 23), 0), { a: 'vira', l: 1 }], 4.6); if (b) manda(b, [...rota(b, x + 118, 0), { a: 'vira', l: -1 }], 4.6); abreEspaco(x, [c.por, c.quem]);
      }
      if (c.tipo === 'espaco') { c.sala = E.estufas >= 5 ? 4 : 3; const x = xSala(c.sala); const a = gente.get(c.por), b = gente.get(c.quem); a.livre = b.livre = false; manda(b, [...rota(b, x + 66, 0), { a: 'vira', l: 1 }], 4.6); manda(a, [...rota(a, x + 118, 0), { a: 'vira', l: -1 }], 4.6); c.espera = [a, b]; abreEspaco(x, [c.por, c.quem]); }
    }
    function dirige() {
      if (!cena && fila.length) comeca(fila.shift());
      if (!cena) { if (junta(E)) mira(...SALAO); else if ((E.fase === 'capitao' || E.fase === 'engenheiro') && gente.get(E.cargo[0]).x > 900) mira(...COMANDO); else inteira(); return; }
      const c = cena;
      if (c.espera) { // o relógio da cena só anda quando todo mundo chegou
        if (agora - c.t0 > 500) miraSala(c.sala); if (c.espera.some((b) => b.fila.length) && agora - c.t0 < 9000) return; c.espera = null; c.t0 = agora; }
      const t = agora - c.t0;
      if (c.tipo === 'ordem') mira(...COMANDO); if (c.tipo === 'motim') inteira();
      if (c.tipo === 'estufa') { if (t < 4200) { if (c.k < 5) miraSala(c.k); else mira(...CABINE); } else inteira(); }
      if (c.tipo === 'motor') { if (t < 2700) mira(24, 200, 560, 420); else inteira(); }
      if (c.tipo === 'exame' || c.tipo === 'radar' || c.tipo === 'troca' || c.tipo === 'botao') { if (t < c.dur - 900) miraSala(c.sala); else inteira(); }
      if (c.tipo === 'espaco') { if (t < 4300) miraSala(c.sala); else inteira(); if (t > 4200 && !c.saiu) { c.saiu = true; vaiPraFora(gente.get(c.quem)); } }
      if (t > c.dur) { cena = null; zona = null; if (!junta(E)) gente.forEach((b, id) => { b.pose = null; if (b.fora || cenaCom(id)) return; if (!((E.fase === 'capitao' || E.fase === 'engenheiro') && E.cargo.includes(id))) { b.posto = b.vai = null; b.livre = true; } }); }
    }
    function vaiPraFora(b, ja) { b.livre = false; b.fila = []; b.tubo = b.y = 0; b.assento = null; b.posto = null; b.fora = { t: ja ? -1e9 : agora, x0: xSala(cena && cena.sala || 3) + 70 }; }

    // -------------------------------------------------------------- desenha
    function quadro(c, W, H, t) {
      const dt = lim(t - agora, 0, 60); agora = Math.max(agora, t);
      if (!E) return;
      dirige();
      const q = calmo ? 1 : 1 - Math.exp(-dt / 330); cam.x += (alvo.x - cam.x) * q; cam.y += (alvo.y - cam.y) * q; cam.z += (alvo.z - cam.z) * q;
      const queima = mot.filter((m) => m.on && agora > m.t).length; const arranca = cena && cena.tipo === 'motor' && agora - cena.t0 > 1000 && agora - cena.t0 < 2500 ? 5 : 0; vel += ((PASSO[queima] + (calmo ? 0 : arranca)) * (calmo ? .35 : 1) - vel) * lim(dt / 420); anda += dt / 1000 * vel;
      chega += (queima - chega) * lim(dt / 900); aperto += (E.motim - aperto) * lim(dt / 600);
      gente.forEach((b) => moveBoneco(b, dt));

      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(ceu(W, H), 0, 0, W, H);
      const empe = W < H * 1.05, u = Math.max(empe ? Math.min(W / 640, H / 900) : Math.min(W / 1180, H / 820), px * (curta ? .66 : .6)); // medida dos textos de fora
      // estrelas: três camadas pela velocidade
      for (const e of estrelas) { const x = ((e.x - anda * .03 * e.z) % 1 + 1) % 1 * (W + 40) - 20, y = e.y * H, r = e.r * u * 1.1; c.globalAlpha = .35 + .6 * treme(agora / 700 + e.f, 1); c.fillStyle = e.c; const rastro = (calmo ? 0 : Math.max(0, vel - 1.2)) * 10 * e.z * u; if (rastro > 1) c.fillRect(x, y - r * .6, rastro + r * 2, r * 1.2); else { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
      c.globalAlpha = 1;
      const cab = E.semTexto ? 0 : 1; // só a nave, sem os textos de fora (no alto do celular)
      const topo = cab ? (curta ? 66 : empe ? 150 : 96) * u : 6 * u, base = cab ? (curta ? 62 : empe ? 190 : 118) * u : 6 * u, area = H - topo - base;
      const k0 = Math.min((W - 8 * u) / (MW - 40), area / (MH - 90)); const z = k0 * cam.z;
      // ao longe, um planeta ou uma pedra de vez em quando: só aparece para quem anda
      for (const [quando, alt, qual] of vistas) { const f = ((anda * .022 + 4.9 - quando) % 4.9), r = [46, 30, 18][qual] * u; if (f > 1 || anda * .022 < quando) continue; const x = W + r * 2 - f * (W + r * 4), y = alt * H; c.save(); c.translate(x, y); c.globalAlpha = .9; longe(c, qual, r); c.restore(); }
      const cx = W / 2, cy = topo + area / 2;
      c.save(); c.translate(cx, cy); c.scale(z, z);
      const mexe = calmo ? 0 : Math.min(1, vel / 1.6), forte = calmo ? 0 : Math.max(0, vel - 3), flut = Math.sin(agora / 1900) * 5 * mexe + (treme(agora / 34, 1) - .5) * forte * .5, incl = Math.sin(agora / 2600) * .007 * mexe + (!calmo && cena && cena.tipo === 'motim' ? Math.sin(agora / 70) * .006 * Math.sin(lim((agora - cena.t0) / cena.dur) * Math.PI) : 0); c.translate(MW / 2 - cam.x, MH / 2 - cam.y); c.translate(0, flut); c.rotate(incl); c.translate(-MW / 2, -MH / 2);
      naves(c); c.restore();
      if (!calmo && vel > 3) for (let i = 0; i < 12; i++) { const z = 1.6 + ruido(i) * 1.6, x = ((ruido(i * 3) - anda * .05 * z) % 1.3 + 1.3) % 1.3 * W - W * .15; c.fillStyle = `rgba(255,255,255,${.1 + .035 * Math.min(5, vel - 3)})`; c.fillRect(x, ruido(i * 7 + 2) * H, vel * 15 * z * u, 1.8 * u); }
      if (cab) textos(c, W, H, u, empe);
      c.restore();
    }
    function longe(c, qual, r) {
      if (qual === 2) { c.rotate(anda * .5); c.fillStyle = '#6E5A8E'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i * .7, q = r * (.8 + ruido(i + 3) * .4); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.fillStyle = '#55447A'; for (const [x, y, q] of [[-.3, -.2, .24], [.35, .2, .17], [-.05, .45, .13]]) { c.beginPath(); c.arc(x * r, y * r, q * r, 0, 7); c.fill(); } return; }
      const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, qual ? '#8AE0C8' : '#FFB676'); g.addColorStop(1, qual ? '#2B6F9C' : '#A83F78'); if (!qual) { c.save(); c.rotate(-.35); c.strokeStyle = 'rgba(255,220,170,.55)'; c.lineWidth = r * .16; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * .42, 0, Math.PI, Math.PI * 2); c.stroke(); c.restore(); }
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-r, -r * .35, r * 2, r * .2); c.fillRect(-r, r * .2, r * 2, r * .13); c.fillStyle = 'rgba(20,10,50,.25)'; c.beginPath(); c.arc(-r * .35, -r * .35, r * 1.35, 0, 7); c.rect(r * 2, -r * 2, -r * 4, r * 4); c.fill('evenodd'); c.restore();
      if (!qual) { c.save(); c.rotate(-.35); c.strokeStyle = '#FFDCAA'; c.lineWidth = r * .16; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * .42, 0, 0, Math.PI); c.stroke(); c.restore(); }
    }

    function naves(c) {
      // gente do lado de fora, atrás da nave
      gente.forEach((b) => { if (b.fora) fora(c, b); });
      // fogo dos motores
      G.MOTOR.forEach((y, k) => { const m = mot[k], on = m.on && agora > m.t; if (on) { const n = fase(agora, m.t, m.t + 500), f = .86 + treme(agora / 60 + k * 7, 1) * .3, L = (92 + Math.min(8, vel) * 7) * salta(n) * f; c.save(); c.translate(104, y); brilho(c, -L * .35, 0, 96, '95,227,242', .55 * n); chama(c, L, 30); c.restore(); } else if (sorte() < .004) solta({ x: 100, y: y + (sorte() - .5) * 20, vx: -20, vy: -6, vida: 900, r: 5, cor: '150,140,190', cresce: 1 });
        poe(c, on ? 'motor1' : 'motor0', 100, y); });
      poe(c, 'casco');
      termometro(c);
      if (E.motim > 0 || cena && cena.tipo === 'motim') { const p = .5 + .5 * Math.sin(agora / (cena && cena.tipo === 'motim' ? 70 : E.motim > 1 ? 170 : 420)); brilho(c, 862, 118, 46, '255,60,60', .85 * p); c.fillStyle = p > .5 ? '#FF5A4D' : '#A92C46'; c.beginPath(); c.arc(862, 118, 7, 0, 7); c.fill(); }
      for (let k = 0; k < 5; k++) salaViva(c, k);
      cabineViva(c); salaoVivo(c);
      // quem está de pé, de trás para a frente
      if (cena && cena.sala !== undefined && !cena.espera) frenteSala(c, cena.sala);
      const lista = [...gente.values()].filter((b) => !b.fora).sort((a, b) => a.faixa - b.faixa);
      for (const b of lista) if (!(cena && !cena.espera && cena.quem === b.id && (cena.tipo === 'espaco' || cena.tipo === 'exame'))) pessoa(c, b);
      if (cena && cena.tipo === 'motim') { const t = agora - cena.t0, a = suave(fase(t, 0, 300)) * (1 - suave(fase(t, cena.dur - 500, cena.dur))); c.save(); c.globalAlpha = a; c.fillStyle = `rgba(255,30,50,${.13 + .13 * Math.sin(agora / 110)})`; c.beginPath(); for (const l of [[[214, 190], [984, 190], [1075, 206], [1160, 258], [1215, 335], [1236, 430], [214, 430]], [[214, 466], [1235, 466], [1216, 535], [1168, 595], [1100, 628], [1040, 636], [214, 636]]]) { l.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); } c.fill(); gente.forEach((b) => { if (b.fora || b.pose !== 'protesta') return; const y = (b.assento ? b.assento.y : chao(b.d)) - 122 - Math.abs(Math.sin(agora / 160 + b.pisca)) * 6; caixa(c, b.x - 13, y - 26, 26, 28, 9); c.fillStyle = CREME; c.fill(); c.beginPath(); c.moveTo(b.x - 5, y); c.lineTo(b.x + 5, y); c.lineTo(b.x, y + 8); c.fill(); letra(c, '!', b.x, y - 5, 21, { f: TITULO, p: 800, a: 'center', cor: VERMELHO }); }); c.restore(); }
      const palco = cena && !cena.espera && cena.sala !== undefined && cena.sala !== null ? cena.sala : -1;
      for (let k = 0; k < 5; k++) if (k !== palco) frenteSala(c, k);
      poe(c, 'painel'); poe(c, 'moldura');
      poe(c, 'mesaCom', 1081, 595);
      if (palco >= 0) { const t = agora - cena.t0, a = .5 * suave(fase(t, 0, 500)) * (1 - suave(fase(t, cena.tipo === 'espaco' ? 4000 : cena.dur - 1100, cena.tipo === 'espaco' ? 4600 : cena.dur - 500))), x = xSala(palco); if (a > 0) { c.fillStyle = `rgba(9,6,34,${a})`; c.beginPath(); c.rect(-400, -400, 2100, 1700); c.rect(x, G.Y0, SALA.w, SALA.h); c.fill('evenodd'); } }
      if (cena && !cena.espera && cena.tipo === 'exame') exame(c, cena, agora - cena.t0);
      if (cena && !cena.espera && cena.tipo === 'espaco') espaco(c, cena, agora - cena.t0);
      if (E.fase === 'fim' && E.fim) festa(c);
      if (emCena('radar')) radar(c, cena, agora - cena.t0); if (emCena('troca')) troca(c, cena, agora - cena.t0); if (emCena('botao')) botao(c, cena, agora - cena.t0);
      nomesDasSalas(c); cartasNoComando(c);
      for (let i = particulas.length - 1; i >= 0; i--) { const p = particulas[i], a = (agora - p.t) / p.vida; if (a >= 1) { particulas.splice(i, 1); continue; } const s = (agora - p.t) / 1000, x = p.x + p.vx * s, y = p.y + p.vy * s + p.g * s * s / 2; c.globalAlpha = (1 - a) * (p.o || 1); if (p.folha) { c.save(); c.translate(x, y); c.rotate(s * 6 + p.r); c.fillStyle = p.folha; c.beginPath(); c.ellipse(0, 0, p.r * 1.7, p.r * .7, 0, 0, 7); c.fill(); c.restore(); } else if (p.luz) brilho(c, x, y, p.r * 2.6, p.cor, .9); else { c.fillStyle = `rgb(${p.cor})`; c.beginPath(); c.arc(x, y, p.r * (p.cresce ? 1 + a * 2.5 : 1 - a * .5), 0, 7); c.fill(); } } c.globalAlpha = 1;
    }
    function chama(c, L, h) { const g = c.createLinearGradient(0, 0, -L, 0); g.addColorStop(0, '#fff'); g.addColorStop(.28, '#A6F6FF'); g.addColorStop(.62, 'rgba(56,185,238,.85)'); g.addColorStop(1, 'rgba(75,91,232,0)'); c.fillStyle = g; const w = treme(agora / 45, 1) * 5 - 2.5; c.beginPath(); c.moveTo(0, -h); c.bezierCurveTo(-L * .4, -h * 1.15, -L * .75, -h * .4 + w, -L, w); c.bezierCurveTo(-L * .75, h * .4 + w, -L * .4, h * 1.15, 0, h); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -h * .5); c.quadraticCurveTo(-L * .34, -h * .4, -L * .55, w * .5); c.quadraticCurveTo(-L * .34, h * .4, 0, h * .5); c.fill(); }
    function termometro(c) { const x0 = G.X0, L = G.SALA * 5; let v = 0; salas.forEach((s, k) => { if (s.q && k < 5) v = Math.max(v, k + sai(fase(agora, s.t, s.t + 1500))); }); caixa(c, x0, 164, L, 17, 8.5); c.fillStyle = '#4A3862'; c.fill(); if (v > .02) { const g = c.createLinearGradient(x0, 0, x0 + L, 0); g.addColorStop(0, '#FFD65E'); g.addColorStop(.6, '#FF7A3C'); g.addColorStop(1, '#F0304A'); caixa(c, x0, 164, Math.max(17, L * v / 5), 17, 8.5); c.fillStyle = g; c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; caixa(c, x0 + 7, 167, Math.max(4, L * v / 5 - 14), 4, 2); c.fill(); }
      c.fillStyle = 'rgba(255,248,234,.5)'; for (let k = 1; k < 5; k++) c.fillRect(x0 + k * 140 - 1, 167, 2, 11); const quente = v >= 2.98, x = x0 + 420, pu = quente ? 1 + Math.sin(agora / 260) * .06 : 1; if (quente) brilho(c, x, 172, 46, '255,110,60', .6); c.save(); c.translate(x, 172); c.scale(pu, pu); c.beginPath(); c.arc(0, 0, 19, 0, 7); c.fillStyle = quente ? '#FF4A35' : '#6E5C86'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#FFF6E2'; c.stroke(); c.fillStyle = quente ? '#FFF3B0' : '#CFC4E6'; c.beginPath(); c.moveTo(0, -11); c.bezierCurveTo(7, -3, 8, 1, 8, 4); c.arc(0, 4, 8, 0, Math.PI); c.bezierCurveTo(-8, 0, -4, -1, -4, -5); c.bezierCurveTo(-1, -4, 0, -7, 0, -11); c.fill(); c.restore(); }

    function estrelasNoVidro(c, x, y, r, s) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); for (let i = 0; i < 6; i++) { const px = x + r - ((ruido(i + s) * 2 * r + anda * 9 * (.4 + ruido(i * 3 + s))) % (2 * r)), py = y - r + ruido(i * 7 + s) * 2 * r; c.fillStyle = '#fff'; c.globalAlpha = .8; c.beginPath(); c.arc(px, py, .8 + ruido(i + 5) * .9, 0, 7); c.fill(); } c.globalAlpha = 1; c.restore(); }
    /** O fundo de uma sala: fria, quente, ou a onda de calor passando de uma para a outra. */
    function salaViva(c, k) {
      const x = xSala(k), y = G.Y0, tp = tipos[k], s = salas[k], w = SALA.w, h = SALA.h; const a = s.q ? fase(agora, s.t, s.t + 1700) : 0;
      if (a < 1) { poe(c, 'f_' + tp, x, y); vivoFrio(c, k, tp, x, y); if (s.q && agora > s.t - 800 && a === 0 && treme(agora / 55, 1) > .5) { c.fillStyle = 'rgba(8,10,40,.45)'; c.fillRect(x, y, w, h); } }
      if (a > 0) {
        c.save(); if (a < 1) { const yy = y + h - (h + 24) * suave(a); c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 8; i++) c.lineTo(x + w * i / 8, yy + Math.sin(agora / 90 + i * 1.4) * 7); c.lineTo(x + w, y + h); c.clip(); }
        poe(c, 'q_' + tp, x, y); vivoQuente(c, k, tp, x, y); c.restore();
        if (a < 1) { const yy = y + h - (h + 24) * suave(a); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalCompositeOperation = 'lighter'; brilho(c, x + w / 2, yy, 110, '255,190,80', .75); c.restore(); if (sorte() < .7) solta({ x: x + sorte() * w, y: yy + 8, vx: (sorte() - .5) * 30, vy: -50 - sorte() * 50, vida: 900, r: 2.6, cor: '255,214,110', luz: 1 }); }
        matoAtras(c, k, x, y);
      }
    }
    function vivoFrio(c, k, tp, x, y) {
      const luz = .06 + .05 * treme(agora / 340 + k * 9, 1); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, y, 0, y + 212); g.addColorStop(0, `rgba(190,240,255,${luz * 3.2})`); g.addColorStop(1, 'rgba(190,240,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x + 40, y + 6); c.lineTo(x + 100, y + 6); c.lineTo(x + 134, y + 212); c.lineTo(x + 6, y + 212); c.fill(); c.restore(); vivoIgual(c, tp, x, y, 1); }
    function vivoQuente(c, k, tp, x, y) { vivoIgual(c, tp, x, y, .7); c.save(); c.globalCompositeOperation = 'lighter'; brilho(c, x + 70, y + 34, 120, '255,214,120', .34 + .12 * treme(agora / 420 + k * 5, 1)); c.restore(); }
    function vivoIgual(c, tp, x, y, o) {
      if (tp === 'quarto') estrelasNoVidro(c, x + 104, y + 62, 16, 3); if (tp === 'cozinha') { estrelasNoVidro(c, x + 36, y + 60, 16, 9); if (sorte() < .03) solta({ x: x + 124, y: y + 132, vx: 3, vy: -13, vida: 1500, r: 3, cor: '255,255,255', cresce: 1, o: .35 }); }
      if (tp === 'quarto' && sorte() < .012) solta({ x: x + 84, y: y + 92, vx: 7, vy: -12, vida: 1700, r: 2.2, cor: '255,255,255', o: .6 });
      if (tp === 'exame') { c.save(); c.globalAlpha = o; c.strokeStyle = '#5FF2A8'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 34; i++) { const f = (i / 34 + agora / 1500) % 1, b = f > .4 && f < .46 ? -8 : f > .46 && f < .52 ? 9 : 0; c.lineTo(x + 18 + i, y + 115 + b); } c.stroke(); c.restore(); }
      if (tp === 'radar') { c.save(); c.globalAlpha = o; c.translate(x + 70, y + 94); const a = agora / 900 % (Math.PI * 2); for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(95,242,180,${.36 * (1 - i / 14)})`; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 42, a - (i + 1) * .07, a - i * .07); c.fill(); } for (const [px, py] of [[18, -14], [-22, 8], [6, 25]]) { const d = ((a - Math.atan2(py, px)) % 6.283 + 6.283) % 6.283; c.fillStyle = `rgba(220,255,160,${lim(1 - d / 4)})`; c.beginPath(); c.arc(px, py, 3.4, 0, 7); c.fill(); } c.restore(); }
      if (tp === 'espaco' || tp === 'botao') porta(c, x + 70, y + (tp === 'espaco' ? 100 : 80), tp === 'espaco' ? 46 : 36, emCena('espaco') && tipos[cena.sala] === tp ? abre(agora - cena.t0) : emCena('botao') && tp === 'botao' ? abreBotao(agora - cena.t0) : 0);
      if (tp === 'botao') { c.save(); c.globalCompositeOperation = 'lighter'; brilho(c, x + 70, y + 146, 40, '255,60,80', (E.estufas >= 5 ? .5 : .16) * (.6 + .4 * Math.sin(agora / 380))); c.restore(); const q = emCena('botao') ? aperta(agora - cena.t0) : 0; c.save(); c.translate(x + 70, y + 160); c.scale(1 + .06 * q, 1 - .58 * q); poe(c, 'tampa'); c.restore(); }
      if (tp === 'troca') { const q = emCena('troca') ? 1 - suave(fase(agora - cena.t0, 300, 700)) + suave(fase(agora - cena.t0, 6700, 7100)) : 1; if (q > 0) { c.save(); c.globalAlpha = lim(q); poe(c, 'quepe', x + 70, y + ALMOFADA - (1 - lim(q)) * 14, 1.3); c.restore(); } }
    }
    const ALMOFADA = 160; // onde o quepe assenta na sala de troca
    const emCena = (tipo) => !!cena && !cena.espera && cena.tipo === tipo;
    const aperta = (t) => suave(fase(t, 1500, 1620)) * (1 - suave(fase(t, 2300, 2600)));
    const abreBotao = (t) => suave(fase(t, 1700, 2200)) * (1 - suave(fase(t, 4300, 4800)));
    const abre = (t) => suave(fase(t, 1700, 2300)) * (1 - suave(fase(t, 4000, 4500)));
    /** Escotilha de seis lâminas: a = 0 fechada, 1 aberta para o espaço. */
    function porta(c, x, y, r, a) {
      c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = '#07061F'; c.fillRect(-r, -r, 2 * r, 2 * r); if (a > 0) { brilho(c, r * .3, r * .3, r * 1.2, '123,58,196', .7); estrelasNoVidro(c, 0, 0, r, 21); }
      for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3 + a * .7); c.translate(a * r * 1.05, 0); const g = c.createLinearGradient(0, -r, 0, r * .6); g.addColorStop(0, '#D6D0F0'); g.addColorStop(1, '#7D72B4'); c.fillStyle = i % 2 ? g : '#A79DD3'; c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 1.3, -r * .75); c.lineTo(r * 1.3, r * .75); c.closePath(); c.fill(); c.strokeStyle = 'rgba(70,61,120,.7)'; c.lineWidth = 1.6; c.stroke(); c.restore(); }
      if (a < .05) { c.fillStyle = '#463D78'; c.beginPath(); c.arc(0, 0, r * .2, 0, 7); c.fill(); c.fillStyle = AMBAR; c.beginPath(); c.arc(0, 0, r * .09, 0, 7); c.fill(); }
      c.restore();
    }
    const cresce = (s, a, d) => salta(fase(agora, s.t + 500 + a, s.t + 500 + a + d));
    function planta(c, nome, x, y, e, ang, vira = 1) { if (e <= 0) return; c.save(); c.translate(x, y); c.rotate(ang); c.scale(vira * Math.max(.01, e), Math.max(.01, e)); poe(c, 'm_' + nome); c.restore(); }
    function matoAtras(c, k, x, y) { const s = salas[k], v = (f, a) => Math.sin(agora / f + k * 1.7) * a; c.save(); c.beginPath(); c.rect(x, y, SALA.w, SALA.h); c.clip();
      planta(c, 'costelaE', x + 6 + k % 2 * 8, y + 214, cresce(s, 900, 700), v(1500, .03), 1); planta(c, 'costela', x + 134, y + 214, cresce(s, 700, 800), v(1700, .035) - .1, 1); planta(c, 'samambaia', x + 10, y + 216, cresce(s, 500, 900), v(1300, .04), 1);
      const v1 = cresce(s, 200, 1300), v2 = cresce(s, 400, 1400), v3 = cresce(s, 0, 1100); planta(c, 'cipo1', x + 16, y + 8, v1, v(1400, .05)); planta(c, 'cipo2', x + 126, y + 8, v2, v(1650, .045), -1); planta(c, 'cipo3', x + 94 - (k % 3) * 9, y + 8, v3, v(1200, .06)); c.restore(); }
    /** O que fica na frente de quem passa: folhas do chão, ninho, ovos, filhotes, o pólen no ar. */
    function frenteSala(c, k) {
      const s = salas[k]; if (!s.q || agora < s.t + 500) return; const x = xSala(k), y = G.Y0, tp = tipos[k]; const n = cresce(s, 1000, 600); c.save(); c.beginPath(); c.rect(x, y, SALA.w, SALA.h); c.clip();
      const nx = x + (k % 2 ? 40 : 100), ny = y + 234; planta(c, 'ninho', nx, ny, n, 0);
      const o = (i) => cresce(s, 1300 + i * 170, 520), mexe = (i) => { const f = (agora / 1000 + i * 2.3 + k * 1.1) % 6; return f < .7 ? Math.sin(f * 26) * .13 * (1 - f / .7) : 0; };
      planta(c, 'ovo2', nx - 24, ny - 2, o(0) * .82, mexe(0) - .12); planta(c, 'ovo1', nx + 25, ny - 1, o(1) * .82, mexe(1) + .14); const oa = o(2) * .9; planta(c, 'ovoAberto', nx, ny - 3, oa, mexe(2) * .4);
      if (oa > .6) { const pis = (agora + k * 900) % 3400 < 160 ? .1 : 1, olha = Math.sin(agora / 1100 + k) * 2.2; c.save(); c.translate(nx, ny - 25.500); c.scale(oa, oa); for (const e of [-6.200, 6.200]) { c.fillStyle = '#FFE14A'; c.beginPath(); c.ellipse(e, 0, 4.700, 5 * pis, 0, 0, 7); c.fill(); if (pis === 1) { c.fillStyle = TINTA; c.beginPath(); c.ellipse(e + olha * .6, 0, 1.200, 4, 0, 0, 7); c.fill(); } } c.restore(); }
      const f = fase(agora, s.t + 2600, s.t + 3400); if (f > 0) { const a = agora / 5200 + k * 2, py = y + 100 + Math.sin(a) * 52, dir = Math.cos(a) > 0 ? Math.PI : 0; c.save(); c.globalAlpha = f; c.translate(x + (k % 2 ? 126 : 14), py); c.rotate(dir + Math.sin(agora / 130) * .07 * Math.abs(Math.cos(a))); c.scale(.58, .58); poe(c, 'm_filhote'); c.restore(); }
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const r = ruido(i * 13 + k), tt = (agora / (5200 + r * 3000) + r) % 1, px = x + 12 + ruido(i * 5 + k * 3) * 116 + Math.sin(agora / 900 + i) * 8, py = y + 214 - tt * 190; c.globalAlpha = Math.sin(tt * Math.PI) * .9 * lim((agora - s.t - 1500) / 1500); brilho(c, px, py, 7 + r * 5, '255,226,130', .9); } c.restore();
      if (tp && cena && cena.tipo === 'estufa' && cena.k === k && agora - s.t > 1000 && agora - s.t < 2300 && sorte() < .35) solta({ x: x + 20 + sorte() * 100, y: y + 40 + sorte() * 60, vx: (sorte() - .5) * 50, vy: 30, g: 30, vida: 1600, r: 3.4, folha: sorte() < .5 ? LIMA : G2 });
    }
    function cabineViva(c) { const s = salas[5], a = s.q ? fase(agora, s.t, s.t + 1700) : 0; if (a < 1) poe(c, 'cabine0'); if (a > 0) { c.globalAlpha = a; poe(c, 'cabine1'); c.globalAlpha = 1; } for (let i = 0; i < 6; i++) if (treme(agora / 500 + i * 4, 1) > .55) { c.fillStyle = 'rgba(255,255,255,.55)'; caixa(c, 1035.500 + (i % 3) * 14, 239 + Math.floor(i / 3) * 15, 9, 8, 2.5); c.fill(); }
    }
    function salaoVivo(c) {
      for (const x of [362, 862]) for (const e of [-18, 0, 18]) estrelasNoVidro(c, x + e, 537, 19, x + e);
      { const t = .05 + .8 * chega / 5, q = 1 - t, bz = (a, b, d, e) => q ** 3 * a + 3 * q * q * t * b + 3 * q * t * t * d + t ** 3 * e, x = bz(1066, 1088, 1120, 1158), y = bz(524, 498, 530, 508); brilho(c, x, y, 13, '255,214,110', .5 + .3 * Math.sin(agora / 300)); c.fillStyle = '#FFF6E2'; c.save(); c.translate(x, y); c.rotate(Math.sin(t * 6) * .3); c.beginPath(); c.moveTo(9, 0); c.quadraticCurveTo(2, -6, -7, -4); c.lineTo(-4, 0); c.lineTo(-7, 4); c.quadraticCurveTo(2, 6, 9, 0); c.fill(); c.restore(); }
      const voto = junta(E), dentro = E.pessoas.filter((p) => !p.fora);
      // o telão do salão
      c.save(); caixa(c, 508, 499, 208, 66, 8); c.clip(); const g = c.createLinearGradient(508, 499, 716, 565); g.addColorStop(0, '#1B1356'); g.addColorStop(1, '#2E1F7E'); c.fillStyle = g; c.fillRect(508, 499, 208, 66);
      { c.fillStyle = voto ? 'rgba(167,151,245,.45)' : 'rgba(167,151,245,.9)'; for (let i = 0; i < 22; i++) { const hh = 6 + 24 * treme(agora / 260 + i * 3, 1) * (.4 + .6 * Math.sin(i / 21 * Math.PI)); caixa(c, 522 + i * 8.500, 532 - hh / 2, 4.500, hh, 2); c.fill(); } }
      c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 9; i++) c.fillRect(508, 499 + i * 8, 208, 3); c.restore();
      if (voto) { // refletores e nomes no degrau do palco
        for (const p of dentro) { const x = lugarVoto(p.id), b = gente.get(p.id); c.save(); c.globalCompositeOperation = 'lighter'; const gg = c.createLinearGradient(0, 478, 0, 612); gg.addColorStop(0, 'rgba(255,244,200,.26)'); gg.addColorStop(1, 'rgba(255,244,200,.02)'); c.fillStyle = gg; c.beginPath(); c.moveTo(x - 9, 478); c.lineTo(x + 9, 478); c.lineTo(x + 30, 612); c.lineTo(x - 30, 612); c.fill(); c.restore(); if (E.dupla && E.dupla.includes(p.id)) { c.save(); c.globalCompositeOperation = 'lighter'; brilho(c, x, 600, 44, '255,200,80', .5); c.restore(); } void b; } }
    }
    function nomesDasSalas(c) {
      for (let k = 0; k < 5; k++) { const q = salas[k].q && agora > salas[k].t + 1200, x = xSala(k); c.beginPath(); c.arc(x + 20, 448, 11.500, 0, 7); c.fillStyle = q ? '#FF8A45' : '#5B4FA6'; c.fill(); letra(c, String(k + 1), x + 20, 453.500, 15, { f: TITULO, p: 800, a: 'center', cor: q ? '#3A0F2A' : CREME }); letra(c, N.poder[PODER[tipos[k]]], x + 37, 453, 15.500, { max: 97, cor: q ? '#FFD9A8' : '#E6DFFB' }); }
      const q = salas[5].q; c.beginPath(); c.arc(1038, 448, 11.500, 0, 7); c.fillStyle = q ? '#FF8A45' : '#5B4FA6'; c.fill(); letra(c, '6', 1038, 453.500, 15, { f: TITULO, p: 800, a: 'center', cor: q ? '#3A0F2A' : CREME }); letra(c, `${N.reptilianos} vencem`, 1055, 453, 15.500, { max: 172, cor: q ? '#FFD9A8' : '#E6DFFB' });
      { const la = (E.cargo || []).map((id) => gente.get(id)).filter((b) => b && b.posto !== null); if (!la.length) letra(c, N.comando, 1082, 630.500, 15.500, { a: 'center', p: 800, cor: '#BDF3EE' }); for (const b of la) { const p = P(b.id); caixa(c, b.x - 38, 615, 76, 20, 7); c.fillStyle = TRAJES[b.traje].cor; c.fill(); letra(c, p.nome, b.x, 630.500, 15.500, { a: 'center', p: 800, max: 66, cor: TRAJES[b.traje].letra }); } }
      const voto = junta(E); if (!voto) { letra(c, N.votacao, 612, 630.500, 15.500, { a: 'center', p: 800, cor: '#D9D0FF' }); return; } const l = E.pessoas.filter((p) => !p.fora), w = 672 / l.length; for (const p of l) { const x = lugarVoto(p.id), a = TRAJES[p.traje]; caixa(c, x - w / 2 + 3, 615, w - 6, 20, 7); const b = gente.get(p.id), ab = E.fase === 'revelado' && agora > b.tVira + 260; c.fillStyle = ab ? (p.voto ? VERDE : VERMELHO) : a.cor; c.fill(); letra(c, p.nome, x, 630.500, 15.500, { a: 'center', p: 800, max: w - 14, cor: ab ? '#fff' : a.letra }); }
    }
    /** A revelação do fim: primeiro os Reptilianos, um por um, e o Basilisco por último. De 0 (disfarce) a 1 (rosto de verdade). */
    function virou(p) {
      if (!p.papel || p.papel === 'tripulante') return 0; const l = E.pessoas.filter((o) => o.papel === 'reptiliano'), k = p.papel === 'lider' ? l.length + 1 : l.findIndex((o) => o.id === p.id);
      return fase(agora, tFim + k * 700, tFim + k * 700 + 420);
    }
    function festa(c) {
      const t = agora - tFim, evil = E.pessoas.filter((o) => o.papel === 'reptiliano').length, tudo = t > (evil + 1) * 700 + 900, venceu = (p) => E.fim.vence === 'tripulacao' ? p.papel === 'tripulante' : E.fim.vence === 'reptilianos' && p.papel !== 'tripulante';
      for (const p of E.pessoas) { const b = gente.get(p.id); if (b.fila.length) continue; const quer = tudo && venceu(p) ? 'pula' : !tudo && t > 0 && p.papel === 'tripulante' ? 'olha' : null; if (b.pose !== quer || (quer === 'pula' && agora - b.tPose > 1500)) { b.pose = quer; b.tPose = agora; } }
      if (tudo && E.fim.vence && t < 14000 && sorte() < .5) { const l = E.pessoas.filter(venceu), p = l[Math.floor(sorte() * l.length)]; if (p) solta({ x: lugarVoto(p.id) + (sorte() - .5) * 50, y: 488, vx: (sorte() - .5) * 40, vy: 10 + sorte() * 20, g: 40, vida: 2000, r: 2.6, folha: ['#FFD23F', '#5FE3F2', '#FF7A94', '#8BD448', '#C9A8FF'][Math.floor(sorte() * 5)] }); }
      for (const p of E.pessoas) { const q = virou(p); if (q < .5 || !p.papel) continue; const b = gente.get(p.id), x = b.x, e = salta((q - .5) * 2), w = 672 / E.pessoas.length, lider = p.papel === 'lider', larg = Math.min(w - 4, lider ? 74 : 78); c.save(); c.translate(x, 496); c.scale(e, e); if (lider) { c.save(); c.globalCompositeOperation = 'lighter'; brilho(c, 0, 0, 60, '255,200,80', .45); c.restore(); } caixa(c, -larg / 2, -11, larg, 20, 8); c.fillStyle = lider ? '#FFC24A' : '#8BD448'; c.fill(); letra(c, lider ? N.lider : N.reptiliano, 0, 4, 14, { p: 800, a: 'center', max: larg - 8, cor: '#1C1030' }); c.restore(); }
    }
    function pessoa(c, b) {
      const p = P(b.id); if (!p) return; const voto = junta(E);
      if (b.tQuerVoto && voto && !b.fila.length && b.pose !== 'ergue') { b.pose = 'ergue'; b.tPose = agora; }
      const yy = b.assento ? b.assento.y : chao(b.d) + b.y + (b.d ? 6 + b.faixa * 5 : 5 + b.faixa * 13), ent = salta(fase(agora, b.tEntrou, b.tEntrou + 500));
      if (!b.tubo && !b.assento) { c.fillStyle = 'rgba(12,8,40,.32)'; c.beginPath(); c.ellipse(b.x, yy, 19, 4.5, 0, 0, 7); c.fill(); }
      const qual = chapeuDe(b.id), comanda = qual >= 0; b.tQuepe = comanda ? b.tQuepe || (cena && cena.tipo === 'troca' ? agora - 500 : agora) : 0;
      c.save(); c.translate(b.x, yy); b.menor = (b.menor ?? 1) + ((voto ? .84 : b.posto !== null ? .95 : b.d ? .94 : 1) - (b.menor ?? 1)) * .12; const esc = b.menor * ent; boneco(c, b, { esc, chapeu: qual === 1 ? 'capacete' : 'quepe', quepe: comanda ? salta(fase(agora, b.tQuepe, b.tQuepe + 500)) : 0, vira: E.fase === 'fim' ? virou(p) : 0, placa: b.pose === 'ergue' && voto ? { voto: E.fase === 'revelado' ? p.voto : null } : null }); c.restore();
      const quente = b.d === 0 && !b.tubo && b.x > G.X0 && b.x < G.X0 + 700 && salas[Math.floor((b.x - G.X0) / 140)].q; if (quente && (agora + b.pisca * 2) % 2600 < 700) { const a = ((agora + b.pisca * 2) % 2600) / 700; c.globalAlpha = 1 - a; c.fillStyle = '#9BE8FF'; c.beginPath(); c.arc(b.x + 22 * b.lado, yy - 84 + a * 16, 2.8, 0, 7); c.fill(); c.globalAlpha = 1; }
      if (!voto && b.posto === null && cam.z < 1.35 && !b.tubo) letra(c, p.nome, b.x, yy - (qual >= 0 ? 110 + b.f.sobe : 101 + b.f.alto), 14.500, { a: 'center', p: 800, borda: 4 });
    }
    /** Quem foi mandado pro espaço sai voando por trás da nave, de cara espantada, e vai embora até virar um pontinho. */
    function fora(c, b) {
      const f = b.fora, d = agora - f.t; if (d > 4700) return; const t = fase(d, 0, 4000), q = 1 - t, bz = (a, m, k, e) => q ** 3 * a + 3 * q * q * t * m + 3 * q * t * t * k + t ** 3 * e, x = bz(f.x0, f.x0 - 90, 960, 1215), y = bz(230, -40, -70, 70), e = t < .35 ? mis(.3, 1.15, suave(t / .35)) : mis(1.15, .03, suave((t - .35) / .65));
      if (t < 1) { c.save(); c.translate(x, y); c.rotate(d / 330); c.translate(0, 48 * e); boneco(c, { ...b, andando: 0, tubo: 0, posto: null, assento: null, lado: 1 }, { esc: e, pose: 'voa', rosto: 's' }); c.restore(); }
      const s = fase(d, 3850, 4650); if (s > 0 && s < 1) { const r = 34 * Math.sin(s * Math.PI); c.save(); c.translate(1215, 70); c.rotate(s * 1.2); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? r * .16 : r; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); } c.fill(); c.restore(); }
    }

    // -------------------------------------------------------------- a cabine: as ordens passam viradas para baixo
    // Três para o Capitão, duas para o Engenheiro, uma para o painel. Qual delas foi para o lixo não diz nada: é sempre a do meio.
    function verso(c, w) { const h = w * 1.4; caixa(c, -w / 2, -h / 2, w, h, w * .16); c.fillStyle = '#FFF8EA'; c.fill(); caixa(c, -w * .42, -h / 2 + w * .08, w * .84, h - w * .16, w * .11); c.fillStyle = '#5B45B8'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = w * .06; c.beginPath(); c.arc(0, 0, w * .19, 0, 7); c.stroke(); c.beginPath(); c.ellipse(0, 0, w * .33, w * .1, -.4, 0, 7); c.stroke(); }
    function voa(c, de, para, t, w) { const e = suave(lim(t)); c.save(); c.translate(mis(de[0], para[0], e), mis(de[1], para[1], e) - Math.sin(e * Math.PI) * 26); c.rotate(mis(de[2], para[2], e)); const k = mis(de[3] ?? 1, para[3] ?? 1, e); c.scale(k, k); if (k > .02) verso(c, w); c.restore(); }
    function cartasNoComando(c) {
      const [cx, ex] = G.COMANDO, sobe = Math.sin(agora / 480) * 2, o = cena && cena.tipo === 'ordem' ? cena : null;
      const CAP = [[cx - 15, 583, -.2], [cx + 6, 578, 0], [cx + 27, 583, .2]].map(([x, y, a]) => [x, y + sobe, a]), ENG = [[ex - 24, 580, -.13], [ex - 1, 580, .13]].map(([x, y, a]) => [x, y - sobe, a]), CIMA = [1119, 470, 0, .3], LIXO = [1081, 594, 1.4, .1], w = 24;
      if (E.fase === 'capitao' && !cena) { const b = gente.get(E.cargo[0]); if (b && b.posto === 0 && !tMao) tMao = agora + 500; if (tMao) for (const i of [0, 2, 1]) voa(c, CIMA, CAP[i], fase(agora, tMao + i * 170, tMao + 620 + i * 170) || 0, agora > tMao + i * 170 ? w : .01); }
      if (E.fase === 'engenheiro' && !cena) { const t = agora - tPassa; if (t < 700) voa(c, CAP[1], LIXO, t / 650, w); voa(c, CAP[0], ENG[0], (t - 350) / 650, w); voa(c, CAP[2], ENG[1], (t - 500) / 650, w); }
      if (o) { const t = agora - o.t0; if (!o.sozinha && t < 600) voa(c, ENG[1], LIXO, t / 560, w);
        const s = suave(fase(t, 150, 900)), v = fase(t, 1000, 1500), fim = suave(fase(t, 3200, 3700)), so = o.sozinha, de = so ? CIMA : ENG[0], meio = [1119, 546], some = [1081, 592], x = mis(mis(de[0], meio[0], s), some[0], fim), y = mis(mis(de[1], meio[1], s), some[1], fim), L = mis(mis(so ? 4 : w, 112, s), 4, fim), gira = Math.cos(v * Math.PI), abriu = v > .5, quente = o.qual === 'estufa';
        if (s > 0) { c.save(); c.globalAlpha = .62 * s * (1 - fim); c.fillStyle = '#0B0826'; c.fillRect(-400, -400, 2100, 1700); c.restore(); }
        if (abriu && fim < 1) { c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; brilho(c, 0, 0, 170, quente ? '255,150,70' : '80,200,255', .75 * (1 - fim)); const rg = c.createRadialGradient(0, 0, 60, 0, 0, 210); rg.addColorStop(0, quente ? 'rgba(255,190,90,.34)' : 'rgba(150,230,255,.34)'); rg.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = rg; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + agora / 2600; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 210 * (1 - fim), a, a + .22); c.fill(); } c.restore(); }
        c.save(); c.translate(x, y); c.rotate(Math.sin(agora / 700) * .02 + (1 - s) * -.14); c.scale(Math.max(.03, Math.abs(gira)) * (1 + .1 * Math.sin(v * Math.PI)), 1 + .1 * Math.sin(v * Math.PI)); if (!abriu) verso(c, L); else { c.drawImage(img[quente ? 'cEstufa' : 'cMotor'].i, -L / 2, -L * .7, L, L * 1.4); letra(c, quente ? N.estufa : N.motor, 0, L * .7 - L * .1, L * .15, { f: TITULO, p: 800, a: 'center', max: L * .8 }); } c.restore();
        if (abriu && t < 2300 && sorte() < .6) { const a = sorte() * 6.28; solta({ x: meio[0] + Math.cos(a) * 60, y: meio[1] + Math.sin(a) * 80, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, vida: 900, r: 3, cor: quente ? '255,206,110' : '170,240,255', luz: 1 }); } }
    }

    // -------------------------------------------------------------- cena: exame de sangue
    // Igual para todo mundo: o frasco é sempre lilás, o visor mostra "?" e o resultado sai num envelope fechado.
    function exame(c, k, t) {
      const x = xSala(k.sala), y = G.CHAO1, b = gente.get(k.quem), a = gente.get(k.por), lado = 1;
      c.save();
      // a maca vem para a frente
      const m = salta(fase(t, 0, 500)); c.save(); c.translate(x + 88, y + 9); c.scale(m, m); c.fillStyle = 'rgba(12,8,40,.3)'; c.beginPath(); c.ellipse(0, 1, 44, 5, 0, 0, 7); c.fill(); c.strokeStyle = '#6F64A8'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-28, -4); c.lineTo(-28, -26); c.moveTo(28, -4); c.lineTo(28, -26); c.stroke(); c.fillStyle = '#463D78'; for (const q of [-28, 28]) { c.beginPath(); c.arc(q, -2, 4.500, 0, 7); c.fill(); } caixa(c, -40, -36, 80, 13, 6); c.fillStyle = '#fff'; c.fill(); caixa(c, -40, -28, 80, 6, 3); c.fillStyle = '#B7C9E6'; c.fill(); c.restore();
      const medo = t > 1500 && t < 3300, alivio = t > 3600; const pica = t > 2700 && t < 3000 ? Math.sin(t / 22) * 1.4 : 0;
      c.save(); c.translate(x + 88 + pica, y - 11); b.lado = -1; boneco(c, { ...b, andando: 0 }, { pose: 'maca', rosto: medo ? 's' : t > 700 && t < 1500 || alivio && t < 4400 ? 'p' : undefined }); c.restore();
      // o anel de luz passa de cima a baixo
      const r = fase(t, 500, 1700); if (r > 0 && r < 1) { const yy = mis(y - 128, y - 22, .5 - .5 * Math.cos(r * Math.PI * 2)); c.save(); c.globalCompositeOperation = 'lighter'; brilho(c, x + 88, yy, 50, '95,227,242', .5); c.strokeStyle = 'rgba(160,246,255,.95)'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(x + 88, yy, 38, 9, 0, 0, 7); c.stroke(); c.restore(); }
      // o braço do robô desce do teto com a seringa
      const d = suave(fase(t, 1500, 2600)) * (1 - suave(fase(t, 3500, 4100))); if (d > 0) { const px = x + 104, py = mis(y - 214, y - 62, d); c.strokeStyle = '#6F64A8'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(px + 22, y - 212); c.quadraticCurveTo(px + 40, (y - 212 + py) / 2, px + 6, py - 26); c.stroke(); c.strokeStyle = '#D6D0F0'; c.lineWidth = 4; c.stroke(); c.save(); c.translate(px, py - 22); c.rotate(.42); caixa(c, -8, -20, 16, 32, 4); c.fillStyle = 'rgba(234,246,255,.92)'; c.fill(); const ch = fase(t, 2800, 3400); c.fillStyle = '#B28BFF'; caixa(c, -6, 10 - 26 * ch, 12, Math.max(.1, 26 * ch), 2); c.fill(); c.fillStyle = CORAL; caixa(c, -11, -26, 22, 8, 3); c.fill(); c.strokeStyle = '#8A80BD'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 12); c.lineTo(0, 27); c.stroke(); c.restore(); if (t > 2680 && t < 3050) { const q = fase(t, 2680, 3050); c.save(); c.translate(x + 92, y - 40); c.strokeStyle = '#FFE46B'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 7; i++) { const an = i * .9; c.moveTo(Math.cos(an) * (6 + q * 12), Math.sin(an) * (6 + q * 12)); c.lineTo(Math.cos(an) * (11 + q * 20), Math.sin(an) * (11 + q * 20)); } c.globalAlpha = 1 - q; c.stroke(); c.restore(); } }
      // curativo de coração
      const cu = mola(fase(t, 3700, 4500)); if (cu > 0) { c.save(); c.translate(x + 79, y - 50); c.scale(cu, cu); c.fillStyle = '#FF7A94'; c.beginPath(); c.moveTo(0, 7); c.bezierCurveTo(-13, -3, -6, -11, 0, -4); c.bezierCurveTo(6, -11, 13, -3, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.stroke(); c.restore(); }
      // a máquina pensa: "?" girando, sem cor de resposta
      const mq = salta(fase(t, 3900, 4500)); const mx = x + 52, my = y - 160; if (mq > 0) { c.save(); c.translate(mx, my); c.scale(mq, mq); brilho(c, 0, 0, 60, '178,139,255', .5); caixa(c, -31, -27, 62, 54, 13); c.fillStyle = '#EFE8FB'; c.fill(); caixa(c, -25, -21, 50, 36, 8); c.fillStyle = '#1B1356'; c.fill(); const pensa = t < 6000; if (pensa) { c.save(); c.scale(Math.cos(t / 170), 1); letra(c, '?', 0, 7, 28, { f: TITULO, p: 800, a: 'center', cor: '#C9A8FF' }); c.restore(); } else { c.strokeStyle = '#C9A8FF'; c.lineWidth = 3.2; c.beginPath(); c.arc(0, -8, 6, Math.PI, 0); c.lineTo(6, -3); c.moveTo(-6, -8); c.lineTo(-6, -3); c.stroke(); caixa(c, -10, -4, 20, 15, 4); c.fillStyle = '#C9A8FF'; c.fill(); c.fillStyle = '#1B1356'; c.beginPath(); c.arc(0, 2, 2.4, 0, 7); c.fill(); c.fillRect(-1.1, 2, 2.2, 5); } for (let i = 0; i < 4; i++) { c.fillStyle = Math.floor(t / 180) % 4 === i || !pensa ? '#B28BFF' : '#CFC4E6'; c.beginPath(); c.arc(-15 + i * 10, 21, 2.700, 0, 7); c.fill(); } c.restore(); }
      // envelope fechado, da máquina para a mão de quem pediu
      const e = fase(t, 6000, 6800); if (e > 0) { const ex = mis(mx, x + 34, suave(e)), ey = mis(my + 8, y - 60, suave(e)) - Math.sin(e * Math.PI) * 18; c.save(); c.translate(ex, ey); c.rotate(mis(-.5, -.12, e)); c.scale(.5 + .5 * e, .5 + .5 * e); caixa(c, -17, -12, 34, 24, 4); c.fillStyle = '#FFF8EA'; c.fill(); c.strokeStyle = '#CDB4AE'; c.lineWidth = 1.800; c.stroke(); c.beginPath(); c.moveTo(-16, -11); c.lineTo(0, 3); c.lineTo(16, -11); c.stroke(); c.fillStyle = '#7C5CE0'; c.beginPath(); c.arc(0, 2, 5, 0, 7); c.fill(); c.restore(); }
      a.lado = lado; a.pose = t > 6500 ? 'aponta' : t > 400 && t < 1400 ? 'acena' : null; if (a.pose === 'aponta' && t < 6560) a.tPose = agora; if (a.pose === 'acena' && t < 460) a.tPose = agora;
      c.restore();
    }

    // -------------------------------------------------------------- cena: mandar pro espaço
    function espaco(c, k, t) {
      const x = xSala(k.sala), y = G.CHAO1, b = gente.get(k.quem), a = gente.get(k.por), hy = G.Y0 + (tipos[k.sala] === 'espaco' ? 100 : 80);
      // luz de aviso girando
      if (t < 4600) { c.save(); c.beginPath(); c.rect(x, G.Y0, 140, 240); c.clip(); c.globalCompositeOperation = 'lighter'; const an = t / 260; for (const s of [0, Math.PI]) { c.fillStyle = 'rgba(255,120,60,.2)'; c.beginPath(); c.moveTo(x + 70, G.Y0 + 14); c.arc(x + 70, G.Y0 + 14, 260, an + s, an + s + .5); c.fill(); } c.restore(); }
      a.lado = -1; a.pose = t > 1200 && t < 4300 ? 'aponta' : null;
      if (b.fora) return;
      const ab = abre(t), vai = entra(fase(t, 2500, 4150));
      if (ab > .1) { c.save(); c.beginPath(); c.rect(x, G.Y0, 140, 212); c.clip(); c.strokeStyle = 'rgba(230,250,255,.55)'; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const an = i * .53 + ruido(i), q = (t / 460 + ruido(i * 3)) % 1, r1 = mis(120, 40, q), r2 = r1 + 20; c.globalAlpha = ab * Math.sin(q * Math.PI); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x + 70 + Math.cos(an) * r1, hy + Math.sin(an) * r1); c.lineTo(x + 70 + Math.cos(an) * r2, hy + Math.sin(an) * r2); c.stroke(); } c.restore(); c.globalAlpha = 1; }
      const sobe = suave(fase(t, 1900, 2700)); const px = mis(x + 66, x + 70, vai), py = mis(mis(y + 8, y - 34, sobe), hy + 6, vai), e = mis(1, .16, vai);
      c.save(); if (vai > .55) { c.beginPath(); c.arc(x + 70, hy, tipos[k.sala] === 'espaco' ? 46 : 36, 0, 7); c.clip(); } if (sobe < .1) { c.fillStyle = 'rgba(12,8,40,.32)'; c.beginPath(); c.ellipse(px, y + 8, 19, 4.500, 0, 0, 7); c.fill(); } c.translate(px, py); c.translate(0, -45 * e * sobe); c.rotate(Math.sin(t / 300) * .1 * sobe + vai * 5.5); c.translate(0, 45 * e * sobe); boneco(c, { ...b, andando: 0, lado: 1 }, { esc: e, pose: sobe > .15 ? 'voa' : t > 700 ? 'susto' : 'olha', rosto: t > 700 ? 's' : undefined }); c.restore();
    }

    // -------------------------------------------------------------- cena: radar
    // Três cartas viradas sobem do visor, só quem usou o poder olha, e elas voltam para a pilha na mesma ordem.
    function radar(c, k, t) {
      const x = xSala(k.sala) + 70, y = G.Y0 + 94, a = gente.get(k.por); if (!a.fila.length) a.lado = 1;
      const quer = t > 500 && t < 1700 ? 'aponta' : t > 2700 && t < 5400 ? 'olha' : null; if (a.pose !== quer) { a.pose = quer; a.tPose = agora; }
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { const q = fase(t, 600 + i * 420, 1900 + i * 420); if (q > 0 && q < 1) { c.globalAlpha = (1 - q) * .8; c.strokeStyle = '#7CFFC0'; c.lineWidth = 5 * (1 - q) + 1; c.beginPath(); c.arc(x, y, 12 + q * 62, 0, 7); c.stroke(); } }
      c.globalAlpha = 1; const luz = suave(fase(t, 1500, 2300)) * (1 - suave(fase(t, 5700, 6500))); if (luz > 0) brilho(c, x, y, 95, '95,242,180', .5 * luz); c.restore();
      for (const i of [0, 2, 1]) { const s = salta(fase(t, 1700 + i * 260, 2350 + i * 260)), v = suave(fase(t, 5500 + (2 - i) * 170, 6200 + (2 - i) * 170)), q = Math.min(s, 1 - v); if (q <= 0) continue; const b = Math.sin(agora / 420 + i) * 2.5;
        c.save(); c.translate(x + (i - 1) * 40 * q, y + ([4, -8, 4][i] + b) * q); c.rotate((i - 1) * .13 * q); c.scale(q, q); c.fillStyle = 'rgba(9,6,34,.35)'; caixa(c, -17, -23, 38, 53, 7); c.fill(); verso(c, 38); c.restore(); }
      if (t > 1700 && t < 2900 && sorte() < .4) { const an = sorte() * 6.28; solta({ x: x + Math.cos(an) * 40, y: y + Math.sin(an) * 40, vx: Math.cos(an) * 30, vy: Math.sin(an) * 30, vida: 800, r: 2.4, cor: '150,255,205', luz: 1 }); }
    }

    // -------------------------------------------------------------- cena: troca de comando
    // O quepe sai da cabeça de quem manda, pousa na almofada e vai para a cabeça de quem foi escolhido.
    function troca(c, k, t) {
      const x = xSala(k.sala) + 70, yA = G.Y0 + ALMOFADA, a = gente.get(k.por), b = gente.get(k.quem), topo = (o) => [o.x, chao(0) + 5 + o.faixa * 13 - (72 + o.f.sobe) * (o.menor || 1)];
      a.lado = 1; b.lado = -1; const pa = t > 4300 && t < 6400 ? 'acena' : null, pb = t > 1500 && t < 3200 ? 'olha' : t > 4400 && t < 5900 ? 'pula' : null; if (a.pose !== pa) { a.pose = pa; a.tPose = agora; } if (b.pose !== pb) { b.pose = pb; b.tPose = agora; }
      const luz = suave(fase(t, 900, 1700)) * (1 - suave(fase(t, 5600, 6600))); if (luz > 0) { c.save(); c.globalCompositeOperation = 'lighter'; brilho(c, x, yA - 8, 70, '255,214,120', .5 * luz * (.85 + .15 * Math.sin(agora / 160))); c.restore(); }
      if (t < 900 || t > 4100) { if (t > 4100 && t < 4700 && sorte() < .7) { const [px, py] = topo(b); solta({ x: px + (sorte() - .5) * 40, y: py - 10, vx: (sorte() - .5) * 70, vy: -50 - sorte() * 40, g: 90, vida: 1000, r: 2.8, cor: ['255,214,110', '255,255,255', '95,227,242'][Math.floor(sorte() * 3)] }); } return; }
      const [ax, ay] = topo(a), [bx, by] = topo(b); let px, py, e, g = 0;
      if (t < 2100) { const q = suave(fase(t, 900, 1900)); px = mis(ax, x, q); py = mis(ay, yA, q) - Math.sin(q * Math.PI) * 34; e = mis(a.menor || 1, 1.35, q); g = -.25 * Math.sin(q * Math.PI); }
      else { const q = suave(fase(t, 3000, 4050)); const pulo = t < 3000 ? Math.abs(Math.sin(fase(t, 2100, 3000) * Math.PI * 2)) * 5 : 0; px = mis(x, bx, q); py = mis(yA, by, q) - Math.sin(q * Math.PI) * 40 - pulo; e = mis(1.35, b.menor || 1, q); g = q * Math.PI * 2; }
      c.save(); c.translate(px, py - 20 * e); c.rotate(g); poe(c, 'quepe', 0, 20 * e, e); c.restore();
      if (sorte() < .35) solta({ x: px + (sorte() - .5) * 30, y: py - 20, vy: 12, vida: 700, r: 2, cor: '255,226,150', luz: 1 });
    }

    // -------------------------------------------------------------- cena: botão vermelho
    // Os dois apertam juntos, a escotilha abre e as duas ordens, ainda viradas, vão embora.
    function botao(c, k, t) {
      const x = xSala(k.sala) + 70, hy = G.Y0 + 80, a = gente.get(k.por), b = gente.get(k.quem); a.lado = 1; b.lado = -1;
      const pose = t > 500 && t < 2500 ? 'aperta' : t > 2600 && t < 4400 ? 'olha' : null; for (const o of [a, b]) if (o.pose !== pose) { o.pose = pose; o.tPose = pose === 'aperta' ? k.t0 + 500 : agora; }
      if (t > 1500 && t < 4900) { c.save(); c.beginPath(); c.rect(x - 70, G.Y0, 140, 240); c.clip(); c.globalCompositeOperation = 'lighter'; const an = t / 260, f = 1 - fase(t, 4400, 4900); for (const s of [0, Math.PI]) { c.fillStyle = `rgba(255,60,80,${.2 * f})`; c.beginPath(); c.moveTo(x, G.Y0 + 14); c.arc(x, G.Y0 + 14, 260, an + s, an + s + .5); c.fill(); } c.restore(); }
      const o = fase(t, 1560, 2250); if (o > 0 && o < 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - o; c.strokeStyle = '#FF9AA8'; c.lineWidth = 7 * (1 - o) + 1; c.beginPath(); c.ellipse(x, G.Y0 + 156, 26 + o * 60, 10 + o * 34, 0, 0, 7); c.stroke(); c.restore(); }
      const ab = abreBotao(t); if (ab > .1) { c.save(); c.beginPath(); c.rect(x - 70, G.Y0, 140, 212); c.clip(); c.strokeStyle = 'rgba(230,250,255,.55)'; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const an = i * .53 + ruido(i), q = (t / 460 + ruido(i * 3)) % 1, r1 = mis(104, 32, q), r2 = r1 + 18; c.globalAlpha = ab * Math.sin(q * Math.PI); c.lineWidth = 2.2; c.beginPath(); c.moveTo(x + Math.cos(an) * r1, hy + Math.sin(an) * r1); c.lineTo(x + Math.cos(an) * r2, hy + Math.sin(an) * r2); c.stroke(); } c.restore(); }
      for (const i of [0, 1]) { const s = i ? 1 : -1, sobe = salta(fase(t, 2000 + i * 120, 2600 + i * 120)), vai = entra(fase(t, 2900 + i * 420, 3800 + i * 420)); if (sobe <= 0 || vai >= 1) continue; const px = mis(x + s * mis(46, 34, sobe), x, vai), py = mis(mis(G.Y0 + 160, G.Y0 + 122, sobe) + Math.sin(agora / 200 + i) * 2, hy, vai), e = mis(1, .12, vai);
        c.save(); if (vai > .6) { c.beginPath(); c.arc(x, hy, 36, 0, 7); c.clip(); } c.translate(px, py); c.rotate(s * .16 + vai * s * 5); c.scale(e * sobe, e * sobe); verso(c, 34); c.restore(); }
    }

    // -------------------------------------------------------------- os textos de fora da nave
    function dizer() {
      const c = cena; const q = c && c.quem ? nomeDe(c.quem) : '', p = c && c.por ? nomeDe(c.por) : '';
      if (c && c.tipo === 'motim') return [`${N.motim}!`, 'Três tentativas sem ordem: vale a de cima da pilha.'];
      if (c && c.tipo === 'motor') return [`${N.motor} ligado`, E.motores >= 5 ? 'A nave chegou em casa.' : `Falta${5 - E.motores > 1 ? 'm' : ''} ${5 - E.motores} para chegar em casa.`];
      if (c && c.tipo === 'ordem') { const abriu = agora - c.t0 > 1500; return c.sozinha ? [abriu ? (c.qual === 'motor' ? N.motor : N.estufa) + '!' : 'E a ordem é...', 'Ninguém escolheu: é a de cima da pilha.'] : [abriu ? (c.qual === 'motor' ? N.motor : N.estufa) + '!' : 'E a ordem é...', E.cargo ? `Ordem de ${nomeDe(E.cargo[0])} e ${nomeDe(E.cargo[1])}.` : '']; }
      if (c && c.tipo === 'estufa') return [`${N.estufa} ligada`, E.estufas >= 6 ? `A nave é dos ${N.reptilianos}.` : E.estufas >= 3 ? `Nave quente: se o ${N.lider} for eleito ${N.engenheiro}, os ${N.reptilianos} vencem.` : 'A nave está esquentando.'];
      if (c && c.tipo === 'exame') return [`${p} examina ${q}`, `O resultado aparece só no celular de ${p}.`];
      if (c && c.tipo === 'espaco') return [`${q} vai pro espaço`, c.espera || agora - c.t0 < 8300 ? `Decisão de ${p}.` : c.era ? `Era o ${N.lider}!` : `Não era o ${N.lider}. A viagem continua.`];
      if (c && c.tipo === 'radar') return [`${p} usa o radar`, !c.espera && agora - c.t0 > 6300 ? 'As três voltam para a pilha, na mesma ordem.' : `As três próximas ordens aparecem só no celular de ${p}.`];
      if (c && c.tipo === 'troca') return !c.espera && agora - c.t0 > 4100 ? [`O quepe vai para ${q}`, `Depois desta votação, ele volta para a esquerda de ${p}.`] : [`${p} passa o quepe`, `${N.poder.troca}: quem vai ser ${N.capitao} agora?`];
      if (c && c.tipo === 'botao') return [`${N.botao}!`, !c.espera && agora - c.t0 > 3700 ? `As duas ordens foram pro espaço. O ${N.motim} avança.` : `${p} e ${q} não querem nenhuma das duas ordens.`];
      if (E.fase === 'votacao') { const l = E.pessoas.filter((o) => !o.fora), v = l.filter((o) => o.votou).length; return [`${nomeDe(E.dupla[0])} e ${nomeDe(E.dupla[1])} no comando?`, `${N.capitao}: ${nomeDe(E.dupla[0])}. ${N.engenheiro}: ${nomeDe(E.dupla[1])}. ${v < l.length ? `Votaram ${v} de ${l.length}.` : 'Todo mundo votou.'}`]; }
      if (E.fase === 'revelado') { const s = E.pessoas.filter((o) => o.voto === true).length, n = E.pessoas.filter((o) => o.voto === false).length; if (agora < gente.get(E.pessoas.find((o) => !o.fora).id).tVira + 500) return ['Abrindo os votos', '']; return s > n ? ['A dupla vai para o comando', `${nomeDe(E.dupla[0])} de ${N.capitao}, ${nomeDe(E.dupla[1])} de ${N.engenheiro}.`] : ['A dupla não passou', E.motim >= 2 ? 'A turma se revoltou.' : E.emprestado ? 'O quepe volta para a esquerda de quem passou.' : 'O quepe vai para a esquerda.']; }
      if (E.fase === 'fim') return [E.titulo, E.sub || ''];
      if (E.fase === 'engenheiro' && E.pedido) return E.pedido === 'nao' ? [`${nomeDe(E.cargo[0])} não quis apertar`, `${nomeDe(E.cargo[1])} liga uma das duas.`] : [`${nomeDe(E.cargo[1])} quer apertar o botão`, `${nomeDe(E.cargo[0])} decide: os dois juntos, ou nada.`];
      if (E.fase === 'capitao') return [`${nomeDe(E.cargo[0])} abre três ordens`, `Uma vai para o lixo, duas vão para ${nomeDe(E.cargo[1])}.`];
      if (E.fase === 'engenheiro') return [`Agora é com ${nomeDe(E.cargo[1])}`, 'De duas ordens, só uma vale.'];
      if (E.titulo) return [E.titulo, E.sub || ''];
      return [N.jogo, ''];
    }
    let ult = '', tTexto = 0, velho = null;
    function textos(c, W, H, u, empe) {
      const [a, b] = dizer(), ch = a; if (ch !== ult) { velho = ult; ult = ch; tTexto = agora; } const e = sai(fase(agora, tTexto, tTexto + 380)); void velho;
      const de = fase(cam.z, 1.05, 1.5); // de perto, uma sombra em cima e embaixo segura a leitura
      if (de > 0) { for (const [y0, y1] of [[0, vista.topo * 1.5], [H, H - vista.base * 1.15]]) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(11,8,38,${.96 * de})`); g.addColorStop(.52, `rgba(11,8,38,${.84 * de})`); g.addColorStop(1, 'rgba(11,8,38,0)'); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); } }
      // na mão, o alto da tela já diz o que está acontecendo: aqui só entra o que a nave conta sozinha
      if (curta && (!mao || cena || fila.length || E.fase === 'revelado' || E.fase === 'fim')) { c.save(); c.globalAlpha = e; letra(c, a, 24 * u, 36 * u, 24 * u, { f: TITULO, p: 800, max: W - 48 * u }); if (b) letra(c, b, 24 * u, 60 * u, 19 * u, { p: 600, cor: '#FFD9B8', max: W - 48 * u }); c.restore(); }
      if (!curta) { c.save(); c.globalAlpha = e; c.translate((1 - e) * -26 * u, 0); letra(c, a, 34 * u, 56 * u, 36 * u, { f: TITULO, p: 800, max: W - (empe ? 90 : 150) * u }); if (b) letra(c, b, 35 * u, 88 * u, 21 * u, { p: 600, cor: '#FFD9B8', max: W - (empe ? 90 : 150) * u }); c.restore(); }
      if (E.fase === 'revelado') { const viva = E.pessoas.filter((o) => !o.fora), q = salta(fase(agora, gente.get(viva[0].id).tVira + 700, gente.get(viva[0].id).tVira + 1150)); if (q > 0) { const s = viva.filter((o) => o.voto).length, y = Math.min(vista.topo + vista.livre / 2 + (G.FIM2 + 34 - cam.y) * vista.k0 * cam.z + 62 * u, H - vista.base - 48 * u);
        [[s, VERDE, N.sim, -1], [viva.length - s, VERMELHO, N.nao, 1]].forEach(([k, cor, nome, d]) => { c.save(); c.translate(W / 2 + d * 138 * u, y); c.scale(q, q); caixa(c, -126 * u, -38 * u, 252 * u, 76 * u, 24 * u); c.fillStyle = cor; c.fill(); letra(c, String(k), -94 * u, 20 * u, 56 * u, { f: TITULO, p: 800, cor: '#fff' }); letra(c, nome, 104 * u, 11 * u, 27 * u, { p: 800, a: 'right', cor: '#fff' }); c.restore(); }); } }
      // embaixo: o motim, a última votação e a pilha
      const y = H - (curta ? 34 : 60) * u, acabou = E.fase === 'fim'; if (acabou && curta) return; c.save(); if (acabou) c.globalAlpha = 0; letra(c, N.motim, 34 * u, y - 10 * u, 18 * u, { f: TITULO, p: 800 }); const conta = [cena, ...fila].find((k) => k && k.tipo === 'botao'), acesos = conta && !(cena === conta && !conta.espera && agora - conta.t0 > 5000) ? conta.eraMotim : E.motim; for (let i = 0; i < 3; i++) { const on = i < acesos; c.beginPath(); c.arc((46 + i * 32) * u, y + 14 * u, 10.5 * u, 0, 7); c.fillStyle = on ? CORAL : '#2A2166'; c.fill(); c.lineWidth = 3 * u; c.strokeStyle = on ? '#FFD0C0' : '#5B4FA6'; c.stroke(); } c.restore();
      const l = curta ? [] : E.pessoas, yf = empe ? y - 92 * u : y, w = Math.min(74 * u, (W - (empe ? 24 : 420) * u) / l.length), x0 = W / 2 - w * (l.length - 1) / 2 + (empe ? 0 : 20) * u, r = Math.min(24 * u, w * .36);
      l.forEach((p, i) => { const x = x0 + i * w, yy = yf - 12 * u, av = TRAJES[p.traje]; const saiu = p.fora || gente.get(p.id).fora; c.save(); c.globalAlpha = saiu ? .4 : 1; c.beginPath(); c.arc(x, yy, r, 0, 7); c.fillStyle = av.cor; c.fill(); const k = chapeuDe(p.id), f = gente.get(p.id).f; c.save(); c.beginPath(); c.rect(x - r * 1.6, yy - r * 3, r * 3.2, r * 3); c.arc(x, yy, r, 0, Math.PI); c.clip(); poe(c, (k >= 0 ? 'kc' : 'c') + f.i, x, yy + r * .2, r / 26); if (k >= 0) poe(c, k ? 'capacete' : 'quepe', x, yy + r * .2 - f.sobe * r / 26, r / 26); c.restore(); c.beginPath(); c.arc(x, yy, r, -.1, Math.PI + .1); c.lineWidth = 2.6 * u; c.strokeStyle = CREME; c.stroke(); letra(c, p.nome, x, yy + r + 19 * u, 15.5 * u, { a: 'center', p: 700, max: w - 6 * u });
        if (saiu) { c.globalAlpha = 1; c.translate(x + r * .82, yy - r * .72); c.beginPath(); c.arc(0, 0, r * .5, 0, 7); c.fillStyle = '#5B45B8'; c.fill(); c.lineWidth = 2.4 * u; c.strokeStyle = '#150F33'; c.stroke(); c.fillStyle = '#FFC24A'; c.beginPath(); c.arc(0, 0, r * .2, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = r * .08; c.beginPath(); c.ellipse(0, 0, r * .36, r * .12, -.4, 0, 7); c.stroke(); c.restore(); return; }
        const v = E.fase === 'votacao' ? null : E.fase === 'revelado' && agora < gente.get(p.id).tVira + 300 ? null : p.voto; if (v === true || v === false) { c.translate(x + r * .82, yy - r * .72); c.beginPath(); c.arc(0, 0, r * .5, 0, 7); c.fillStyle = v ? VERDE : VERMELHO; c.fill(); c.lineWidth = 2.4 * u; c.strokeStyle = '#150F33'; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = r * .15; c.lineCap = c.lineJoin = 'round'; const q = r * .21; c.beginPath(); if (v) { c.moveTo(-q, 0); c.lineTo(-q * .25, q * .75); c.lineTo(q * 1.05, -q * .8); } else { c.moveTo(-q * .85, -q * .85); c.lineTo(q * .85, q * .85); c.moveTo(q * .85, -q * .85); c.lineTo(-q * .85, q * .85); } c.stroke(); } c.restore(); });
      c.save(); if (acabou) c.globalAlpha = 0; c.translate(W - 34 * u, y); letra(c, `${E.pilha} ordens`, 0, -10 * u, 18 * u, { f: TITULO, p: 800, a: 'right' }); letra(c, 'na pilha', 0, 14 * u, 16 * u, { p: 600, a: 'right', cor: '#D8D0F0' }); c.restore();
    }
    /** Partida nova na mesma nave: esfria as salas, apaga os motores e chama todo mundo de volta. */
    function zerar() { E = null; anda = 0; cena = null; zona = null; fila.length = 0; particulas.length = 0; gente.clear(); salas.forEach((s) => { s.q = false; s.t = -1e9; }); mot.forEach((m) => { m.on = false; m.t = -1e9; }); tMao = tPassa = 0; ult = ''; }
    return { preparar, vestir, mudar, quadro, zerar, calma: (v) => { calmo = v; }, janela: (o) => { ({ px, mao, curta } = o); }, ocupada: () => !!cena || fila.length > 0, _gente: gente };
  }
  const api = { criar, MW, MH };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Nave = api;
})(typeof window !== 'undefined' ? window : globalThis);
