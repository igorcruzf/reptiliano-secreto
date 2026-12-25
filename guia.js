// O guia que cada um abre no próprio celular, em qualquer momento da partida (botão "Ajuda" e aba "Mesa"), e o "Como se joga" da
// tela inicial.
//
// É igual para todo mundo: fala do jogo, e nunca da partida nem do papel de alguém. Os textos ficam aqui, fáceis de editar à mão; os
// nomes vêm do nomes.js, os números, das regras (game.js), e os desenhos, dos mesmos arquivos das telas.
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports;
  const N = NODE ? require('./nomes.js') : root.NOMES;
  const D = NODE ? require('./desenho.js') : root.Desenho;

  const CONTA = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis'];
  const num = (q, masc) => (masc && q === 1 ? 'um' : masc && q === 2 ? 'dois' : CONTA[q]);

  // ---------------------------------------------------------------- os desenhos
  const quadro = (corpo, caixa) => D.svg(46, 46, corpo).replace(/ viewBox="[^"]*"/, ` viewBox="${caixa}"`).replace('<svg ', '<svg aria-hidden="true" style="width:46px;height:46px;border-radius:12px" ');
  const retrato = (qual, i) => quadro(D.papel(qual, D.AV.prontos[i], D.AV.completa(D.AV.prontos[i]).cor), qual === 'lider' ? '20 60 300 300' : '55 95 230 230');
  const traco = (d, cor = '#FFF6E2', w = 3.4) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const icone = (corpo) => quadro(`<rect width="46" height="46" fill="#4A379E"/>${corpo}`, '0 0 46 46');
  const ICONE = {
    exam: () => icone('<path d="M23 8C30 18 34 23 34 28A11 11 0 0 1 12 28C12 23 16 18 23 8Z" fill="#FF5D6E"/><path d="M17 28a6 6 0 0 0 5 6" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round" opacity=".8"/>'),
    radar: () => icone(`${traco('M23 36V25')}<circle cx="23" cy="23" r="4" fill="#FFC24B"/>${traco('M15.500 30A10 10 0 1 1 30.500 30M10.500 34.500A17 17 0 1 1 35.500 34.500', '#5BE3E8', 3)}`),
    pass: () => icone(`<g transform="translate(23 45) scale(.2)">${D.quepeDele()}</g>`),
    eject: () => icone(`<circle cx="23" cy="23" r="16" fill="#0F0A2C"/><circle cx="23" cy="23" r="16" fill="none" stroke="#FFC24B" stroke-width="4" stroke-dasharray="7 5.500"/><circle cx="17" cy="18" r="1.400" fill="#fff"/><circle cx="29" cy="28" r="1.700" fill="#fff"/><circle cx="27" cy="16" r="1" fill="#fff"/>`),
    button: () => icone('<rect x="9" y="29" width="28" height="9" rx="3" fill="#DCD3F2"/><path d="M12 29C12 17 34 17 34 29Z" fill="#F0304A"/><path d="M16 25c1-3 3-4.500 6-5" stroke="#fff" stroke-width="2.400" fill="none" stroke-linecap="round" opacity=".8"/>'),
  };

  // ---------------------------------------------------------------- os textos
  const PODER = {
    exam: [N.poder.exame, `O ${N.capitao} escolhe uma pessoa e vê, só no celular dele, se o sangue é quente (${N.tripulacao}) ou frio (${N.reptilianos}). Não diz se é o ${N.lider}. Ninguém faz o exame duas vezes.`],
    radar: [N.poder.radar, `O ${N.capitao} vê as três próximas ordens da pilha, sem mudar nada.`],
    pass: [N.poder.troca, `O ${N.capitao} passa o quepe para quem quiser, só para a próxima votação. Depois, o quepe volta para a esquerda de quem passou.`],
    eject: [N.poder.espaco, `O ${N.capitao} manda alguém pro espaço. Se for o ${N.lider}, a ${N.tripulacao} vence na hora. Se não for, a pessoa sai da partida, e ninguém fica sabendo o papel dela.`],
  };

  const DUVIDAS = [
    ['Quem começa com o quepe?', 'A mesa escolhe do jeito que quiser. Depois ele anda sempre para a esquerda.'],
    ['Posso contar o meu papel?', 'Pode dizer o que quiser, e pode mentir. Só não vale mostrar o celular.'],
    [`O ${N.capitao} e o ${N.engenheiro} podem conversar?`, 'Enquanto escolhem as ordens, não: nem falar, nem fazer sinal. Depois que uma liga, podem contar tudo, ou mentir.'],
    ['Deu empate na votação?', 'A dupla não passa. Precisa de mais da metade.'],
    [`Quem foi ${N.engenheiro} pode ser ${N.capitao} em seguida?`, 'Pode. O que não pode é ser Engenheiro de novo.'],
    ['Fui pro espaço. E agora?', 'Você assiste até o fim, sem votar e sem contar nada. Se a sua turma vencer, você vence junto.'],
    ['Alguém ficou sem sinal?', 'Se era essa pessoa que decidia, quem organiza volta a rodada: as ordens vão para o lixo, e a mesa escolhe outra dupla. Numa votação, dá para abrir os votos sem ela.'],
    ['Alguém foi embora?', `A partida segue sem a pessoa. Se for o ${N.lider}, ou se sobrarem menos de três, ela acaba sem ninguém vencer.`],
    ['Chegou gente no meio?', 'Quem chega assiste e joga na próxima partida.'],
  ];

  /** O poder de cada Estufa, juntando os tamanhos de mesa em que é igual. */
  function mesas(R) {
    const l = [];
    for (let q = R.MIN_PLAYERS; q <= R.MAX_PLAYERS; q++) {
      const p = R.powersFor(q), u = l[l.length - 1];
      if (u && u.p === p) u.ate = q; else l.push({ p, de: q, ate: q });
    }
    return l;
  }

  /** As partes do guia: [{ name, html }]. `R` é o ReptilianoSecreto (game.js). */
  function guide(R) {
    const peca = (desenho, nome, texto) => `<li><i>${desenho}</i><span><b>${nome}</b>${texto}</span></li>`;
    const lista = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    const passos = (l) => `<ol>${l.map((x) => `<li>${x}</li>`).join('')}</ol>`;
    const linhas = []; for (let q = R.MIN_PLAYERS; q <= R.MAX_PLAYERS; q++) linhas.push([q, q - 1 - R.REPTILES[q], R.REPTILES[q]]);
    const M = mesas(R), M1 = M[0];
    return [
      {
        name: 'Papéis',
        html: `<ul class="pecas">
            ${peca(retrato('tripulante', 1), N.tripulante, `Não sabe quem é quem. Precisa descobrir em quem confiar.`)}
            ${peca(retrato('reptiliano', 6), N.reptiliano, `Sabe quem são os outros ${N.reptilianos} e quem é o ${N.lider}. Finge que é da ${N.tripulacao}.`)}
            ${peca(retrato('lider', 0), N.lider, `O chefe dos ${N.reptilianos}. Só sabe quem está com ele quando a partida tem até ${M1.ate} pessoas.`)}
          </ul>
          <h3>Quem vence</h3>
          <p>A <b>${N.tripulacao}</b> vence de dois jeitos:</p>
          ${lista([`${num(R.TO_WIN.motor, true)} ${N.motores} ligados`, `o ${N.lider} mandado pro espaço`])}
          <p>Os <b>${N.reptilianos}</b> também:</p>
          ${lista([`${num(R.TO_WIN.estufa)} ${N.estufas} ligadas`, `o ${N.lider} eleito ${N.engenheiro}, com ${num(R.HOT)} ${N.estufas} ou mais ligadas`])}
          <h3>Quantos de cada</h3>
          <table><tr><th>Pessoas</th><th>${N.tripulantes}</th><th>${N.reptilianos}</th><th>${N.lider}</th></tr>
            ${linhas.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td><td>1</td></tr>`).join('')}</table>`,
      },
      {
        name: 'Rodada',
        html: `${passos([
            `<b>O quepe.</b> Quem está com ele é o ${N.capitao} e chama alguém para ${N.engenheiro}. Conversem à vontade.`,
            `<b>A votação.</b> Todo mundo vota ${N.sim} ou ${N.nao}, e os votos abrem juntos. A dupla passa com mais da metade.`,
            `<b>As ordens.</b> O ${N.capitao} abre três, joga uma fora e passa duas. O ${N.engenheiro} joga uma fora, e a outra liga. Até ligar, os dois ficam em silêncio.`,
            `<b>A conversa.</b> Os dois contam o que viram, ou mentem. Se a ${N.estufa} abriu um poder, o ${N.capitao} usa agora.`,
            '<b>O quepe anda</b> para a esquerda, e começa outra rodada.',
          ])}
          <h3>${N.motim}</h3>
          <p>Cada dupla que não passa acende uma luz. Na terceira, a ordem de cima da pilha liga sozinha, sem poder, e qualquer um volta a poder ser ${N.engenheiro}. Quando uma ordem liga, as luzes apagam.</p>
          <h3>Quem não pode ser ${N.engenheiro}</h3>
          <p>A última dupla eleita, os dois. Com cinco pessoas ou menos na nave, só o último ${N.engenheiro}.</p>
          <h3>A pilha</h3>
          <p>São ${R.DECK.motor} ${N.motores} e ${R.DECK.estufa} ${N.estufas}. Quando sobram menos de três ordens, o lixo volta para a pilha, embaralhado.</p>`,
      },
      {
        name: 'Poderes',
        html: `<p>Algumas ${N.estufas} dão um poder ao ${N.capitao} daquela rodada. Ele precisa usar.</p>
          <ul class="pecas">${['exam', 'radar', 'pass', 'eject'].map((k) => peca(ICONE[k](), ...PODER[k])).join('')}
            ${peca(ICONE.button(), N.botao, `Com ${num(R.BUTTON)} ${N.estufas} ligadas, o ${N.engenheiro} pode pedir para jogar as duas ordens fora. Se o ${N.capitao} aceitar, nenhuma liga, e o ${N.motim} avança. Se não, uma delas tem que ligar.`)}</ul>
          <h3>Qual ${N.estufa} dá o quê</h3>
          <table><tr><th>${N.estufa}</th>${M.map((m) => `<th>${m.de} a ${m.ate} pessoas</th>`).join('')}</tr>
            ${[0, 1, 2, 3, 4].map((i) => `<tr><td>${i + 1}ª</td>${M.map((m) => `<td>${m.p[i] ? PODER[m.p[i]][0] : 'nada'}</td>`).join('')}</tr>`).join('')}</table>
          <p class="leve">Na tela da mesa, cada sala da nave mostra o poder dela.</p>`,
      },
      { name: 'Dúvidas', html: `<dl>${DUVIDAS.map(([p, r]) => `<dt>${p}</dt><dd>${r}</dd>`).join('')}</dl>` },
    ];
  }

  /** O "Como se joga" da tela inicial. */
  const resumo = (R) => `<ol class="steps">
      <li>Cada pessoa recebe um papel secreto. Quase todo mundo é da ${N.tripulacao}, mas há ${N.reptilianos} disfarçados, e um deles é o ${N.lider}.</li>
      <li>A cada rodada, o ${N.capitao} chama um ${N.engenheiro}, e a mesa vota se os dois vão para o comando.</li>
      <li>O ${N.capitao} abre três ordens e passa duas. O ${N.engenheiro} liga uma: ${N.motor}, que leva a nave para casa, ou ${N.estufa}, que é o que os ${N.reptilianos} querem.</li>
      <li>Saiu ${N.estufa}? Azar, ou alguém está mentindo. Conversem, acusem e votem melhor.</li>
      <li>${num(R.TO_WIN.motor, true).replace(/^./, (c) => c.toUpperCase())} ${N.motores}, ou o ${N.lider} no espaço, e a ${N.tripulacao} vence. ${num(R.TO_WIN.estufa).replace(/^./, (c) => c.toUpperCase())} ${N.estufas}, ou o ${N.lider} de ${N.engenheiro} com a nave quente, e a nave é deles.</li>
    </ol>
    <p class="nota">Os poderes, o ${N.motim} e as dúvidas estão na Ajuda, durante a partida.</p>`;

  const api = { guide, resumo };
  if (NODE) module.exports = api;
  else root.Guia = api;
})(typeof window !== 'undefined' ? window : globalThis);
