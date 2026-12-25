// O avatar da pessoa, em peças que se combinam: pele, cabelo, olhos, nariz, boca, barba, óculos, brincos e o que vai na cabeça.
// Sem dependências; roda no navegador (window.AvatarPecas) e no Node. A roupa não é do avatar: cada jogo veste a sua.
//
//   AvatarPecas.desenha(avatar, { roupa: 'casa', corte: 'corpo' | 'rosto', chapeu: false })  -> SVG em texto
//   AvatarPecas.cabeca(avatar, { olho, boca, vira, limpa, chapeu })                          -> só a cabeça, num quadro de ±90 x ±120
//   AvatarPecas.completa(avatar)                                                             -> troca o que falta ou é desconhecido
//
// Os ids não mudam nem somem depois de publicados. Peça nova entra no fim da lista.
(function (root) {
  'use strict';
  const TINTA = '#150F33', OURO = '#FFC24A';
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const esc = (c, t = .28) => mix(c, '#1B1030', t), cla = (c, t = .3) => mix(c, '#ffffff', t);
  const K = .215; // tamanho da cabeça no corpo
  const cor = (id, nome, c) => ({ id, nome, cor: c }), op = (l) => l.split(' ').map((q) => { const [id, nome] = q.split('='); return { id, nome: (nome || id[0].toUpperCase() + id.slice(1)).replace(/_/g, ' ') }; });
  /** O pedaço do rosto que a miniatura mostra: canto e lado, no quadro da cabeça. */
  const pedaco = (x, y, l) => [x * K, -72 + y * K, l * K, l * K].map((v) => +v.toFixed(2)).join(' ');

  // Cada parte tem um id e as opções dela. `junto`: aparece na aba de outra parte. `corte`: o pedaço que a miniatura mostra.
  // `herda`: de que parte vem o valor de quem montou antes de ela existir. `coberta`: com que peças ela não aparece.
  // Em `coberta`, `livre`: dá para escolher mesmo assim. `titulo`: o nome aparece em cima das opções.
  // `semCor`: opções em que a cor da aba não aparece.
  // `sem`: o que a miniatura tira da frente. Para o sorteio, `raro` é a chance de ficar sem aquilo e `pouco`, o que quase não sai.
  /** As cores da pessoa. Servem também para a roupa: quem montou antes de haver cor da roupa continua com a mesma. */
  const CORES = [cor('vermelho', 'Vermelho', '#E5484D'), cor('laranja', 'Laranja', '#FF8B3D'), cor('amarelo', 'Amarelo', '#FFD23F'), cor('verde', 'Verde', '#8BD448'), cor('turquesa', 'Turquesa', '#12B5A5'), cor('azul-claro', 'Azul-claro', '#38BDF8'), cor('azul', 'Azul', '#3B82F6'), cor('marinho', 'Azul-marinho', '#3A3F9E'), cor('roxo', 'Roxo', '#9B6BF2'), cor('rosa', 'Rosa', '#F274C4'), cor('vinho', 'Vinho', '#A3324F'), cor('branco', 'Branco', '#F4EFE2')];
  const partes = [
    { id: 'pele', nome: 'Tom de pele', tipo: 'cor', junto: 'rosto', opcoes: [cor('p1', 'Muito clara', '#FFE0C9'), cor('p2', 'Clara', '#FBD3B0'), cor('p3', 'Clara dourada', '#F0B48C'), cor('p4', 'Bege', '#DDA374'), cor('p5', 'Morena clara', '#C98C5C'),
      cor('p6', 'Morena', '#B07449'), cor('p7', 'Marrom', '#945C3C'), cor('p8', 'Escura', '#754631'), cor('p9', 'Muito escura', '#5E3929'), cor('p10', 'Retinta', '#4C2D22')] },
    { id: 'rosto', nome: 'Formato do rosto', aba: 'Rosto', tipo: 'peca', corte: pedaco(-120, -122, 252), sem: { oculos: 'nenhum', topo: 'nada', barba: 'nenhuma', cabelo: 'raspado' }, opcoes: op('oval redondo quadrado coracao=Coração fino comprido diamante=Maçãs_altas largo=Queixo_largo bochechudo covinha=Com_covinha') },
    { id: 'corCabelo', nome: 'Cor do cabelo, da barba e da sobrancelha', tipo: 'cor', junto: ['cabelo', 'barba'], pouco: ['vermelho', 'rosa', 'roxo', 'azul', 'verde'], opcoes: [cor('preto', 'Preto', '#241A33'), cor('castanho', 'Castanho', '#563322'), cor('chocolate', 'Castanho-claro', '#845032'), cor('mel', 'Mel', '#B1712F'),
      cor('loiro', 'Loiro', '#F2C04A'), cor('platinado', 'Platinado', '#F3E3B8'), cor('ruivo', 'Ruivo', '#DB6030'), cor('grisalho', 'Grisalho', '#A7A2B8'), cor('branco', 'Branco', '#EDEAF5'), cor('vermelho', 'Vermelho', '#CF2F45'), cor('rosa', 'Rosa', '#F06FB4'), cor('roxo', 'Roxo', '#8B66EA'), cor('azul', 'Azul', '#3E7BF0'), cor('verde', 'Verde', '#3FB573')] },
    { id: 'cabelo', nome: 'Cabelo', tipo: 'peca', sem: { topo: 'nada' }, opcoes: op('curto lado=De_lado topete espetado degrade=Degradê raspado cacheado cachos=Cachos_longos black dreads trancas=Tranças coque franja longo ondulado rabo=Rabo_de_cavalo chiquinhas moicano calvo careca coques=Dois_coques chanel mullet alto=Alto_e_reto') },
    { id: 'corOlhos', nome: 'Cor dos olhos', tipo: 'cor', junto: 'olhos', pouco: ['violeta', 'vermelho'], opcoes: [cor('preto', 'Pretos', '#2B1F42'), cor('castanho', 'Castanhos', '#7A4422'), cor('mel', 'Mel', '#C98A2B'), cor('verde', 'Verdes', '#3E9B57'), cor('azul', 'Azuis', '#3C8FE0'), cor('cinza', 'Cinza', '#8893A8'), cor('violeta', 'Violeta', '#8A5FE0'), cor('vermelho', 'Vermelhos', '#D93A48')] },
    { id: 'olhos', nome: 'Olhos', tipo: 'peca', corte: pedaco(-62, -68, 136), sem: { oculos: 'nenhum', topo: 'nada' }, opcoes: op('redondos grandes puxados amendoados cilios=Com_cílios sono=Com_sono felizes piscada pontinhos') },
    { id: 'sobrancelha', nome: 'Sobrancelha', tipo: 'peca', junto: 'olhos', pouco: ['brava', 'preocupada', 'sem'], corte: pedaco(-62, -84, 136), sem: { oculos: 'nenhum', topo: 'nada' }, opcoes: op('normal grossa fina arqueada reta brava preocupada sem') },
    { id: 'nariz', nome: 'Nariz', tipo: 'peca', corte: pedaco(-44, -30, 100), sem: { oculos: 'nenhum' }, opcoes: op('curvo pequeno redondo largo pontudo comprido arrebitado pontinhos aquilino') },
    { id: 'boca', nome: 'Boca', tipo: 'peca', pouco: ['reta', 'surpresa', 'triste'], corte: pedaco(-50, 6, 112), sem: { oculos: 'nenhum', barba: 'nenhuma' }, opcoes: op('sorriso sorrisao=Sorrisão lado=De_lado reta=Séria lingua=Língua surpresa batom triste dentinhos') },
    { id: 'barba', nome: 'Barba', tipo: 'peca', raro: .62, corte: pedaco(-106, -28, 224), sem: { oculos: 'nenhum' }, opcoes: op('nenhuma=Sem_barba sombra=Sombra_leve porfazer=Por_fazer falhas=Com_falhas fazerbigode=Por_fazer_com_bigode fazerqueixo=Por_fazer_no_queixo rente=Curtinha degrade=Em_degradê desenhada contorno=Só_no_contorno queixo=Só_no_queixo mosca curta cheia longa fino=Bigode_fino bigode bigodao=Bigodão cavanhaque circulo=Fechado costeletas') },
    { id: 'corOculos', nome: 'Cor da armação', tipo: 'cor', junto: 'oculos', opcoes: [cor('preto', 'Preta', '#1B1430'), cor('marrom', 'Marrom', '#8A4B22'), cor('vermelho', 'Vermelha', '#D23A50'), cor('dourado', 'Dourada', '#E0A52E'), cor('prata', 'Prateada', '#A3AEC2'), cor('azul', 'Azul', '#2F6FE0'), cor('rosa', 'Rosa', '#EC5FA8'), cor('verde', 'Verde', '#2C9A5E')] },
    { id: 'oculos', nome: 'Óculos', tipo: 'peca', raro: .55, corte: pedaco(-100, -100, 212), sem: { topo: 'nada' }, opcoes: op('nenhum=Sem_óculos redondo quadrado fino=Fininho gatinho aviador escuro coracao=Coração monoculo=Monóculo tapaolho=Tapa-olho meia=Meia_armação') },
    { id: 'corTopo', nome: 'Cor do que vai na cabeça', tipo: 'cor', junto: 'topo', opcoes: [cor('vermelho', 'Vermelho', '#E5484D'), cor('laranja', 'Laranja', '#F59B1F'), cor('amarelo', 'Amarelo', '#FFD23F'), cor('verde', 'Verde', '#3FA45B'), cor('azul', 'Azul', '#3B82F6'), cor('roxo', 'Roxo', '#8452E0'), cor('rosa', 'Rosa', '#F274C4'), cor('marrom', 'Marrom', '#A3663A'), cor('preto', 'Preto', '#33284F'), cor('branco', 'Branco', '#F4EFE2')] },
    { id: 'topo', nome: 'Topo da cabeça', aba: 'Topo', tipo: 'peca', raro: .6, opcoes: op('nada bone=Boné bonetras=Boné_virado gorro chapeu=Chapéu palha=De_palha cowboy bandana lenco=Lenço tiara laco=Laço flor fone coroa festa=De_festa gato=Orelhinhas turbante boina cartola antenas') },
    { id: 'corBrinco', nome: 'Cor do brinco', tipo: 'cor', junto: 'brincos', opcoes: [cor('dourado', 'Dourado', '#FFC24A'), cor('prata', 'Prateado', '#CFD6E4'), cor('preto', 'Preto', '#33284F'), cor('vermelho', 'Vermelho', '#E5484D'), cor('azul', 'Azul', '#38A3F8'), cor('verde', 'Verde', '#2FB886'), cor('rosa', 'Rosa', '#F274C4')] },
    { id: 'brincos', nome: 'Brincos', tipo: 'peca', raro: .6, corte: pedaco(-150, -34, 130), sem: { topo: 'nada' }, opcoes: op('nenhum=Sem_brinco bolinha argola argolao=Argolão gota perola=Pérola estrela alargador pena umlado=De_um_lado_só') },
    { id: 'marcas', nome: 'Marcas', tipo: 'peca', raro: .7, corte: pedaco(-72, -58, 156), opcoes: op('nenhuma sardas pinta coradas=Bochechas_coradas cicatriz curativo rugas=Rugas_de_sorriso') },
    { id: 'corPiercing', nome: 'Cor do piercing', tipo: 'cor', junto: 'piercing', opcoes: [cor('prata', 'Prateado', '#D5DBE8'), cor('dourado', 'Dourado', '#FFC24A'), cor('preto', 'Preto', '#2E2842'), cor('vermelho', 'Vermelho', '#E5484D'), cor('azul', 'Azul', '#38A3F8'), cor('verde', 'Verde', '#2FB886'), cor('rosa', 'Rosa', '#F274C4')] },
    { id: 'piercing', nome: 'Piercing', tipo: 'peca', raro: .82, corte: pedaco(-114, -84, 232), sem: { topo: 'nada', brincos: 'nenhum', oculos: 'nenhum', barba: 'nenhuma', cabelo: 'raspado' }, opcoes: op('nenhum=Sem_piercing nariz=No_nariz narina=Argola_no_nariz septo sobrancelha labio=No_lábio labret=Embaixo_do_lábio ponte=Entre_os_olhos covinhas=Nas_covinhas helice=No_alto_da_orelha transversal=Barra_na_orelha varios=Vários') },
    { id: 'corTatuagem', nome: 'Cor da tatuagem', tipo: 'cor', junto: 'tatuagem', opcoes: [cor('preto', 'Preta', '#221A3A'), cor('vermelho', 'Vermelha', '#CF2F45'), cor('azul', 'Azul', '#2F62D0'), cor('verde', 'Verde', '#23804E'), cor('roxo', 'Roxa', '#7A43D0'), cor('rosa', 'Rosa', '#D9408F')] },
    { id: 'tatuagem', nome: 'No braço', aba: 'Tatuagem', titulo: true, tipo: 'peca', raro: .75, corte: '3.500 -49 30 30', sem: { roupa: 'regata' }, coberta: { roupa: ['moletom', 'listrada', 'camisa', 'xadrez', 'jaqueta', 'sueter', 'terno'], livre: true, dica: 'A manga desta roupa cobre o braço. A tatuagem aparece com regata ou manga curta.' }, opcoes: op('nenhuma=Sem_tatuagem coracao=Coração estrelas raio lua flor ramo ancora=Âncora ondas faixas cobra fechado=Braço_fechado') },
    { id: 'tatuagemRosto', nome: 'No rosto', tipo: 'peca', junto: 'tatuagem', raro: .93, corte: pedaco(-108, -52, 136), sem: { oculos: 'nenhum', topo: 'nada' }, opcoes: op('nenhuma=Sem_tatuagem coracao=Coração estrela raio lua flor folha tracos=Traços') },
    { id: 'corRoupa', nome: 'Cor da roupa', tipo: 'cor', junto: 'roupa', herda: 'cor', opcoes: [...CORES, cor('preto', 'Preto', '#3A3350'), cor('cinza', 'Cinza', '#9AA0B4'), cor('marrom', 'Marrom', '#96603C'), cor('bege', 'Bege', '#DDBF94')] },
    { id: 'roupa', nome: 'Roupa', tipo: 'peca', corte: '-26 -56 52 52', sem: { barba: 'nenhuma', cabelo: 'curto', topo: 'nada', brincos: 'nenhum' }, opcoes: op('moletom camiseta listrada regata camisa xadrez florida jaqueta sueter=Suéter time=De_time terno jardineira vestido') },
    { id: 'corCalca', nome: 'Cor da calça', tipo: 'cor', junto: 'calca', opcoes: [cor('jeans', 'Jeans', '#3F528F'), cor('claro', 'Jeans claro', '#7FA3D6'), cor('preto', 'Preta', '#2E2842'), cor('cinza', 'Cinza', '#7D8296'), cor('bege', 'Bege', '#CFAE80'), cor('marrom', 'Marrom', '#7A4B30'), cor('verde', 'Verde', '#4C7A50'), cor('vinho', 'Vinho', '#8C2A45'), cor('rosa', 'Rosa', '#EE84BE'), cor('amarelo', 'Amarela', '#F2BE3A'), cor('branco', 'Branca', '#F1ECE0')] },
    { id: 'calca', nome: 'Calça, bermuda ou saia', aba: 'Calça', tipo: 'peca', corte: '-18.500 -34 37 37', sem: { roupa: 'camiseta' }, coberta: { roupa: ['jardineira', 'vestido'], dica: 'Com a jardineira ou o vestido, a calça não aparece.' }, opcoes: op('calca=Calça bermuda saia rasgada listra=Com_listra moletom=De_moletom') },
    { id: 'corSapato', nome: 'Cor do sapato', tipo: 'cor', junto: 'sapato', opcoes: [cor('branco', 'Branco', '#FFF8EA'), cor('preto', 'Preto', '#33284F'), cor('cinza', 'Cinza', '#9AA0B4'), cor('marrom', 'Marrom', '#7A4B30'), cor('caramelo', 'Caramelo', '#C27C3E'), cor('vermelho', 'Vermelho', '#E5484D'), cor('laranja', 'Laranja', '#FF8B3D'), cor('amarelo', 'Amarelo', '#FFD23F'), cor('verde', 'Verde', '#3FA45B'), cor('azul', 'Azul', '#3B82F6'), cor('roxo', 'Roxo', '#8452E0'), cor('rosa', 'Rosa', '#F274C4')] },
    { id: 'sapato', nome: 'Sapato', tipo: 'peca', corte: '-16.500 -24 33 33', pouco: ['patins', 'pantufa', 'descalco'], semCor: ['descalco'], opcoes: op('tenis=Tênis canoalto=Cano_alto corrida=De_corrida bota galocha social sapatilha chinelo sandalia=Sandália patins pantufa descalco=Descalço') },
    { id: 'cor', nome: 'Sua cor', tipo: 'cor', dica: 'É o fundo do seu retrato, e a cor que os jogos usam para marcar você.', opcoes: CORES },
  ];
  const POR = Object.fromEntries(partes.map((p) => [p.id, p]));
  const corDe = (parte, id) => (POR[parte].opcoes.find((o) => o.id === id) || POR[parte].opcoes[0]).cor;
  /** O que falta ou ninguém conhece vira a primeira opção; `herda`: primeiro tenta o valor de outra parte. */
  const completa = (a) => Object.fromEntries(partes.map((p) => [p.id, a && [a[p.id], p.herda && a[p.herda]].find((id) => p.opcoes.some((o) => o.id === id)) || p.opcoes[0].id]));

  // ------------------------------------------------------------------ cabelo: [atrás da cabeça, na frente]
  const bola = (l, c) => l.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
  const risco = (d, c, w = 8, o = 1) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"${o < 1 ? ` opacity="${o}"` : ''}/>`;
  const p = (d, c, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` fill-opacity="${o}"` : ''}/>`;
  const NUCA = 'M-92 -8C-102 -98 -58 -134 0 -134C58 -134 102 -98 92 -8Z';
  const MEIO = 'M-90 -18C-94 -98 -52 -132 0 -132C52 -132 94 -98 90 -18C82 -58 54 -82 0 -96C-54 -82 -82 -58 -90 -18Z';
  const CABELOS = {
    careca: () => ['', risco('M-48 -92C-30 -108 -6 -112 14 -108', '#fff', 10, .5)],
    calvo: (c) => [p('M-96 26C-110 -30 -96 -62 -84 -66L84 -66C96 -62 110 -30 96 26Z', c), risco('M-48 -92C-30 -108 -6 -112 14 -108', '#fff', 10, .5)],
    raspado: (c) => ['', p('M-89 -26C-93 -96 -54 -117 0 -117C54 -117 93 -96 89 -26C84 -58 70 -76 50 -84C16 -92 -24 -92 -52 -84C-72 -74 -84 -56 -89 -26Z', c, .78)],
    degrade: (c, e, l) => [p('M-91 -2C-100 -92 -58 -124 0 -124C58 -124 100 -92 91 -2C88 -30 84 -48 80 -58H-80C-84 -48 -88 -30 -91 -2Z', e, .5), p('M-89 -26C-93 -92 -58 -114 0 -114C58 -114 93 -92 89 -26C85 -54 76 -70 62 -80H-62C-76 -70 -85 -54 -89 -26Z', e, .55) + p('M-70 -78C-84 -118 -56 -146 -8 -146C48 -148 84 -122 72 -80C58 -90 40 -96 20 -96C-10 -96 -44 -92 -70 -78Z', c) + risco('M-46 -114C-28 -128 4 -132 34 -126', l)],
    curto: (c, e, l) => [p(NUCA, e), p('M-88 -40C-88 -108 -48 -132 6 -132C60 -130 92 -98 88 -40C78 -66 62 -84 40 -92C24 -76 -32 -72 -56 -84C-72 -72 -82 -60 -88 -40Z', c) + risco('M-44 -104C-20 -120 20 -122 48 -108', l)],
    lado: (c, e, l) => [p(NUCA, e), p('M-90 -22C-100 -98 -52 -140 10 -138C68 -136 100 -96 90 -22C86 -52 78 -68 64 -78C34 -58 -14 -62 -44 -98C-54 -80 -80 -62 -90 -22Z', c) + risco('M-30 -112C-4 -126 34 -124 58 -106', l)],
    topete: (c, e, l) => [p(NUCA, e), p('M-90 -28C-96 -78 -84 -112 -62 -124C-52 -160 20 -178 82 -146C72 -144 70 -138 74 -132C98 -112 98 -68 90 -28C82 -56 72 -72 56 -84C10 -72 -36 -78 -58 -92C-76 -76 -84 -54 -90 -28Z', c) + risco('M-44 -122C-20 -142 24 -148 56 -138', l, 9)],
    espetado: (c, e, l) => [p(NUCA, e), `<path d="M-88 -26L-102 -66L-82 -74L-92 -116L-56 -104L-48 -150L-14 -118L10 -160L32 -118L62 -148L64 -104L98 -112L82 -72L102 -64L88 -26C82 -54 72 -70 54 -80C20 -66 -26 -68 -56 -80C-74 -68 -84 -52 -88 -26Z" fill="${c}" stroke="${c}" stroke-width="9" stroke-linejoin="round"/>` + risco('M-34 -112L-26 -126M10 -118L14 -134M44 -110L54 -124', l, 7)],
    alto: (c, e, l) => [p(NUCA, e), p('M-88 -34L-93 -140Q-92 -160 -72 -160H72Q92 -160 93 -140L88 -34C82 -60 68 -76 48 -82H-48C-68 -76 -82 -60 -88 -34Z', c) + risco('M-66 -140Q-20 -146 30 -145', l)],
    moicano: (c, e, l) => [p('M-88 -20C-94 -96 -56 -126 0 -126C56 -126 94 -96 88 -20Z', e, .45) + p('M-30 -96C-46 -150 -34 -196 4 -200C-4 -184 22 -186 30 -196C34 -170 48 -170 52 -176C52 -140 44 -112 30 -96Z', e), p('M-24 -84C-38 -132 -26 -174 -2 -186C-4 -164 16 -166 22 -176C26 -152 38 -150 40 -156C42 -128 34 -104 24 -84Q0 -74 -24 -84Z', c) + risco('M-10 -110C-16 -134 -12 -150 -6 -162', l, 7, .8)],
    mullet: (c, e, l) => [p('M-94 -10C-104 -100 -58 -136 0 -136C58 -136 104 -100 94 -10C100 34 114 84 104 124C84 128 66 112 58 84L-58 84C-66 112 -84 128 -104 124C-114 84 -100 34 -94 -10Z', e), `<path d="M-88 -30C-92 -108 -48 -134 4 -134C60 -132 94 -100 88 -30L74 -66L54 -56L38 -82L12 -62L-8 -84L-32 -62L-50 -84L-70 -60Z" fill="${c}" stroke="${c}" stroke-width="7" stroke-linejoin="round"/>` + risco('M-44 -106C-20 -122 20 -122 48 -108', l)],
    cacheado: (c, e) => [bola([[-70, -84, 40], [0, -118, 52], [70, -84, 40], [-92, -36, 32], [92, -36, 32], [-38, -112, 44], [38, -112, 44]], e), bola([[-62, -92, 26], [-24, -104, 28], [18, -104, 28], [58, -92, 26]], c)],
    cachos: (c, e) => [bola([[0, -112, 54], [-46, -106, 46], [46, -106, 46], [-84, -66, 40], [84, -66, 40], [-102, -14, 36], [102, -14, 36], [-104, 38, 36], [104, 38, 36], [-98, 90, 36], [98, 90, 36], [-84, 128, 26], [84, 128, 26]], e) + bola([[-100, 14, 18], [100, 14, 18], [-104, 66, 18], [104, 66, 18]], c), bola([[-70, -80, 24], [-40, -100, 28], [0, -106, 29], [40, -100, 28], [70, -80, 24]], c)],
    black: (c, e, l) => [bola([[0, -62, 122], [-104, -106, 32], [-128, -52, 30], [-116, 6, 28], [104, -106, 32], [128, -52, 30], [116, 6, 28], [-60, -152, 34], [0, -174, 34], [60, -152, 34]], e) + risco('M-92 -112C-72 -146 -36 -164 0 -166', l, 11, .5), p('M-90 -16C-95 -74 -60 -100 0 -100C60 -100 95 -74 90 -16C78 -50 54 -70 0 -70C-54 -70 -78 -50 -90 -16Z', c)],
    dreads: (c, e, l) => [p(NUCA, e) + [-104, -88, 88, 104].map((x, i) => risco(`M${x * .8} -84C${x} -40 ${x} 20 ${x * (i % 3 ? 1 : 1.04)} ${i % 3 ? 112 : 84}`, i % 2 ? c : e, 21)).join('') + [-96, 96].map((x) => `<circle cx="${x * .93}" cy="86" r="8" fill="${OURO}"/>`).join(''), p('M-90 -18C-96 -100 -52 -136 0 -136C52 -136 96 -100 90 -18C82 -58 56 -78 0 -84C-56 -78 -82 -58 -90 -18Z', c) + risco('M-64 -108L-74 -56M-38 -124L-44 -76M-8 -130L-10 -80M24 -128L26 -78M52 -116L60 -66', l, 6, .55)],
    trancas: (c, e, l) => ['<g>' + p(NUCA, e) + [-1, 1].map((s) => [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${s * (96 + i * 2)}" cy="${-14 + i * 28}" rx="18" ry="17" fill="${i % 2 ? c : e}"/>`).join('') + `<circle cx="${s * 106}" cy="122" r="11" fill="${OURO}"/>`).join('') + '</g>', p('M-90 -18C-94 -98 -52 -132 0 -132C52 -132 94 -98 90 -18C82 -58 54 -80 0 -92C-54 -80 -82 -58 -90 -18Z', c) + risco('M0 -132V-92M-40 -124L-30 -86M40 -124L30 -86M-70 -98L-58 -70M70 -98L58 -70', l, 5, .6)],
    franja: (c, e, l) => [p('M-98 76C-112 -20 -104 -134 0 -136C104 -134 112 -20 98 76C92 92 62 92 58 76L-58 76C-62 92 -92 92 -98 76Z', e), p('M-90 4C-98 -92 -54 -130 0 -130C54 -130 98 -92 90 4C84 -34 82 -50 78 -58L-78 -58C-82 -50 -84 -34 -90 4Z', c) + risco('M-62 -84C-44 -108 -4 -114 34 -106', l, 9)],
    chanel: (c, e, l) => [p('M-98 84C-116 -20 -106 -136 0 -138C106 -136 116 -20 98 84C94 100 64 98 58 82L-58 82C-64 98 -94 100 -98 84Z', e), p('M-92 18C-102 -92 -54 -132 0 -132C54 -132 102 -92 92 18C88 -34 66 -76 18 -94C-14 -60 -74 -50 -92 18Z', c) + risco('M-60 -84C-46 -104 -20 -116 6 -116M44 -104C62 -92 74 -72 80 -48', l)],
    longo: (c, e, l) => [p('M-100 0C-112 -106 -62 -138 0 -138C62 -138 112 -106 100 0C104 50 124 100 116 146C108 162 70 160 62 140C66 118 62 100 58 84L-58 84C-62 100 -66 118 -62 140C-70 160 -108 162 -116 146C-124 100 -104 50 -100 0Z', e) + risco('M-100 40C-98 76 -104 104 -98 132M100 40C98 76 104 104 98 132', c, 9), p('M-92 14C-100 -92 -54 -132 0 -132C54 -132 100 -92 92 14C86 -38 60 -78 0 -98C-60 -78 -86 -38 -92 14Z', c) + risco('M-64 -78C-50 -100 -32 -112 -12 -118M12 -118C34 -110 50 -98 62 -80', l)],
    ondulado: (c, e, l) => [p('M-96 0C-108 -106 -62 -140 0 -140C62 -140 108 -106 96 0C96 14 124 22 118 48C112 66 128 78 122 102C116 120 126 128 112 146C94 156 68 150 62 132C66 112 60 98 58 84L-58 84C-60 98 -66 112 -62 132C-68 150 -94 156 -112 146C-126 128 -116 120 -122 102C-128 78 -112 66 -118 48C-124 22 -96 14 -96 0Z', e) + risco('M-100 34C-90 56 -108 74 -98 98C-92 114 -102 124 -94 134M100 34C90 56 108 74 98 98C92 114 102 124 94 134', c, 9), p('M-92 6C-100 -94 -54 -134 6 -134C60 -132 100 -92 92 6C90 -22 70 -34 66 -56C60 -76 40 -74 26 -96C6 -70 -26 -74 -44 -58C-66 -46 -76 -34 -92 6Z', c) + risco('M-56 -86C-38 -106 -14 -114 10 -114', l)],
    rabo: (c, e, l) => [p('M52 -110C120 -150 168 -96 150 -26C144 6 122 26 104 28C120 -8 112 -54 74 -76Z', e) + risco('M100 -112C132 -104 138 -60 128 -20', c, 9) + p(NUCA, e) + `<circle cx="76" cy="-92" r="15" fill="${OURO}"/>`, p('M-90 -14C-98 -94 -54 -130 0 -130C54 -130 96 -98 90 -20C82 -56 66 -76 44 -88C10 -58 -44 -50 -76 -58C-84 -44 -88 -30 -90 -14Z', c) + risco('M-60 -92C-38 -114 6 -120 40 -110', l)],
    coque: (c, e, l) => [`<circle cx="0" cy="-150" r="36" fill="${e}"/>` + risco('M-30 -160A34 34 0 0 1 10 -180', l, 7) + p('M-94 -10C-104 -100 -60 -138 0 -138C60 -138 104 -100 94 -10Z', e) + '<rect x="-26" y="-130" width="52" height="13" rx="6" fill="#FF6A4D"/>', p('M-90 -14C-96 -96 -54 -132 0 -132C54 -132 96 -96 90 -14C82 -46 74 -62 60 -76C30 -64 -26 -62 -58 -78C-74 -62 -84 -44 -90 -14Z', c) + risco('M-66 -92C-44 -116 0 -124 40 -112', l)],
    chiquinhas: (c, e, l) => [[-1, 1].map((s) => p(`M${s * 78} -86C${s * 120} -124 ${s * 158} -92 ${s * 150} -34C${s * 148} -2 ${s * 134} 26 ${s * 112} 34C${s * 116} -2 ${s * 104} -40 ${s * 80} -58Z`, e) + risco(`M${s * 112} -92C${s * 134} -84 ${s * 136} -48 ${s * 130} -16`, c, 9) + `<circle cx="${s * 84}" cy="-76" r="13" fill="#FF6A4D"/>`).join('') + p(NUCA, e), p(MEIO, c) + risco('M0 -130V-98', e, 6) + risco('M-62 -88C-50 -104 -34 -112 -20 -116M20 -116C36 -112 50 -104 60 -90', l)],
    coques: (c, e, l) => [bola([[-72, -128, 35], [72, -128, 35]], e) + risco('M-96 -140A28 28 0 0 1 -74 -154M50 -140A28 28 0 0 1 72 -154', l, 7) + p(NUCA, e), p(MEIO, c) + risco('M0 -130V-98', e, 6) + risco('M-62 -88C-50 -104 -34 -112 -20 -116M20 -116C36 -112 50 -104 60 -90', l)],
  };

  // ------------------------------------------------------------------ o que vai na cabeça
  // aba: até onde o chapéu esconde o cabelo. solto: fica mesmo quando o jogo põe outro chapéu por cima.
  const CHAPEUS = {
    nada: () => '',
    gorro: (c) => p('M-92 -58C-98 -130 -52 -160 0 -160C52 -160 98 -130 92 -58Z', c) + risco('M-60 -124C-44 -144 -10 -150 20 -148', cla(c, .45), 9) + `<rect x="-98" y="-78" width="196" height="32" rx="16" fill="${esc(c, .2)}"/>` + risco('M-60 -72v20M-30 -73v22M0 -74v24M30 -73v22M60 -72v20', esc(c, .42), 5, .7) + `<circle cy="-168" r="18" fill="#FFF3D9"/>`,
    bone: (c) => p('M-93 -56C-99 -130 -52 -154 0 -154C52 -154 99 -130 93 -56Q0 -76 -93 -56Z', c) + p('M10 -153C62 -150 99 -124 93 -56Q74 -62 54 -65C62 -110 44 -140 10 -153Z', esc(c, .16)) + risco('M-62 -118C-46 -136 -20 -142 0 -142', cla(c, .4)) + p('M-46 -66C10 -90 118 -88 148 -52C152 -40 138 -34 124 -38C76 -54 10 -52 -46 -48Q-56 -58 -46 -66Z', esc(c, .3)) + `<circle cy="-154" r="8" fill="${esc(c, .3)}"/>`,
    bonetras: (c) => p('M-126 -34C-132 -52 -110 -72 -84 -72L-78 -46C-94 -46 -112 -34 -126 -34Z', esc(c, .34)) + p('M-93 -54C-99 -130 -52 -154 0 -154C52 -154 99 -130 93 -54Q0 -74 -93 -54Z', c) + risco('M-62 -118C-46 -136 -20 -142 0 -142', cla(c, .4)) + `<path d="M-34 -64Q0 -114 34 -64Q0 -70 -34 -64Z" fill="${esc(c, .62)}"/>` + risco('M-34 -66Q0 -72 34 -66', esc(c, .3), 9) + `<circle cy="-154" r="8" fill="${esc(c, .3)}"/>`,
    boina: (c) => p('M-100 -70C-126 -112 -74 -160 8 -156C82 -152 126 -116 102 -76C62 -58 -44 -54 -100 -70Z', c) + p('M40 -152C96 -142 122 -110 102 -76C86 -68 66 -65 46 -63C76 -86 76 -124 40 -152Z', esc(c, .18)) + risco('M-70 -106C-54 -128 -22 -138 8 -138', cla(c, .4)) + risco('M10 -156Q12 -168 20 -172', esc(c, .3), 9) + risco('M-92 -66C-40 -54 50 -54 94 -70', esc(c, .32), 11),
    palha: (c) => `<ellipse cx="0" cy="-62" rx="150" ry="27" fill="#D9A441"/><ellipse cx="0" cy="-67" rx="150" ry="24" fill="#F6CF73"/>` + p('M-80 -66C-86 -138 -44 -156 0 -156C44 -156 86 -138 80 -66Q0 -48 -80 -66Z', '#F6CF73') + risco('M-60 -128Q0 -148 60 -128M-74 -108Q0 -128 74 -108', '#D9A441', 4, .8) + p('M-82 -86Q0 -66 82 -86L80 -62Q0 -44 -80 -62Z', c) + risco('M-124 -66Q-100 -56 -84 -54M124 -66Q100 -56 84 -54', '#D9A441', 4, .8),
    cowboy: () => p('M-164 -92C-120 -50 120 -50 164 -92C158 -56 104 -34 0 -34C-104 -34 -158 -56 -164 -92Z', '#8A5230') + p('M-74 -58C-82 -112 -68 -160 -40 -164C-20 -166 -12 -150 0 -150C12 -150 20 -166 40 -164C68 -160 82 -112 74 -58Q0 -40 -74 -58Z', '#B06D3E') + risco('M-46 -140C-54 -124 -56 -106 -56 -92', '#D79A63') + p('M-77 -80Q0 -58 77 -80L74 -58Q0 -38 -74 -58Z', '#5E3420') + `<path d="M0 -76l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z" fill="${OURO}"/>`,
    chapeu: (c) => p('M-134 -58C-96 -80 96 -80 134 -58C104 -34 -104 -34 -134 -58Z', esc(c, .25)) + p('M-134 -60C-96 -82 96 -82 134 -60C100 -44 -100 -44 -134 -60Z', c) + p('M-76 -62C-82 -116 -70 -150 -46 -154C-24 -158 -14 -144 0 -142C14 -144 24 -158 46 -154C70 -150 82 -116 76 -62Q0 -44 -76 -62Z', c) + p('M30 -150C36 -156 42 -155 46 -154C70 -150 82 -116 76 -62Q58 -56 40 -54C54 -92 48 -126 30 -150Z', esc(c, .16)) + risco('M-56 -136C-62 -122 -63 -108 -62 -98', cla(c, .4)) + p('M-78 -86Q0 -66 78 -86L76 -62Q0 -44 -76 -62Z', esc(c, .55)),
    festa: (c) => p('M-54 -104L-4 -216L56 -104Q2 -82 -54 -104Z', c) + p('M-4 -216L56 -104Q40 -96 22 -94Z', esc(c, .16)) + bola([[-14, -128, 8], [20, -118, 7], [4, -158, 7], [-28, -108, 5], [34, -140, 0]], '#fff') + `<circle cx="-4" cy="-216" r="15" fill="${OURO}"/>` + bola([[-54, -104, 9], [-32, -96, 9], [-8, -92, 9], [16, -92, 9], [38, -97, 9], [56, -104, 9]], '#FFF3D9'),
    cartola: (c) => `<ellipse cx="0" cy="-60" rx="122" ry="22" fill="#150F28"/><ellipse cx="0" cy="-65" rx="122" ry="20" fill="#2D2448"/>` + p('M-70 -66L-80 -196Q0 -214 80 -196L70 -66Q0 -46 -70 -66Z', '#2D2448') + p('M36 -203Q60 -201 80 -196L70 -66Q52 -61 34 -59Z', '#1C1433') + risco('M-58 -180L-52 -110', '#5B4E86', 9) + p('M-74 -100Q0 -80 74 -100L70 -66Q0 -46 -70 -66Z', c),
    lenco: (c) => p('M-104 40C-116 -84 -66 -140 0 -140C66 -140 116 -84 104 40C104 100 60 142 0 142C-60 142 -104 100 -104 40ZM0 -84C-46 -84 -68 -50 -68 -4C-68 56 -36 98 0 98C36 98 68 56 68 -4C68 -50 46 -84 0 -84Z', c).replace('<path', '<path fill-rule="evenodd"') + risco('M-72 -92C-46 -124 18 -132 58 -108', cla(c, .35), 10) + risco('M-60 106C-20 134 30 132 70 96', esc(c, .3)),
    turbante: (c) => p('M-100 -40C-122 -128 -66 -174 0 -174C66 -174 122 -128 100 -40C74 -78 40 -92 0 -98C-40 -92 -74 -78 -100 -40Z', c) + risco('M-96 -58C-60 -112 -6 -138 74 -150M-100 -92C-70 -130 -30 -152 26 -166M98 -62C70 -100 40 -112 6 -118', esc(c, .26), 7) + risco('M-52 -146C-30 -160 -8 -164 10 -164', cla(c, .4), 7) + `<path d="M0 -122l12 13-12 13-12-13Z" fill="${OURO}" stroke="${esc(c, .4)}" stroke-width="3"/>`,
    bandana: (c) => p('M92 -62L128 -88L124 -58L138 -34L94 -44Z', esc(c, .24)) + p('M-92 -38C-86 -76 -48 -90 0 -90C48 -90 86 -76 92 -38L93 -66C84 -104 46 -118 0 -118C-46 -118 -84 -104 -93 -66Z', c) + bola([[-62, -82, 5], [-32, -98, 5], [0, -104, 5], [32, -98, 5], [62, -82, 5]], '#fff'),
    tiara: (c) => risco('M-91 -48C-90 -112 -50 -128 0 -128C50 -128 90 -112 91 -48', c, 15) + risco('M-70 -100C-50 -118 -26 -122 -4 -123', cla(c, .5), 5),
    laco: (c) => `<g transform="translate(54 -112) rotate(18)">` + p('M0 0C-16 -30 -48 -34 -52 -18C-54 -4 -54 8 -50 20C-42 32 -16 24 0 0Z', c) + p('M0 0C16 -30 48 -34 52 -18C54 -4 54 8 50 20C42 32 16 24 0 0Z', c) + risco('M-40 -12L-20 -4M40 -12L20 -4', esc(c, .3), 6) + `<rect x="-12" y="-14" width="24" height="28" rx="9" fill="${esc(c, .22)}"/></g>`,
    flor: (c) => `<g transform="translate(62 -88)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-20" rx="15" ry="18" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="12" fill="${OURO}"/></g>`,
    fone: (c) => risco('M-98 -14C-108 -132 108 -132 98 -14', '#E9E4F7', 15) + risco('M-70 -92C-50 -110 -24 -114 0 -114', '#fff', 5) + `<rect x="-116" y="-28" width="34" height="62" rx="17" fill="${c}"/><rect x="82" y="-28" width="34" height="62" rx="17" fill="${esc(c, .2)}"/>` + risco('M-106 -10V14', cla(c, .5), 6),
    gato: (c) => risco('M-91 -44C-90 -110 -50 -126 0 -126C50 -126 90 -110 91 -44', esc(c, .3), 9) + [-1, 1].map((s) => `<g transform="translate(${s * 58} -108) rotate(${s * 18}) scale(${s} 1)"><path d="M-30 10C-24 -30 -4 -56 6 -62C20 -46 32 -16 32 14Z" fill="${c}" stroke="${c}" stroke-width="7" stroke-linejoin="round"/><path d="M-14 4C-10 -20 0 -36 6 -42C14 -30 18 -12 18 6Z" fill="#FFC9DC"/></g>`).join(''),
    antenas: (c) => risco('M-91 -44C-90 -110 -50 -126 0 -126C50 -126 90 -110 91 -44', esc(c, .3), 9) + [-1, 1].map((s) => risco(`M${s * 34} -120C${s * 30} -146 ${s * 50} -152 ${s * 52} -178`, esc(c, .3), 7) + `<circle cx="${s * 52}" cy="-188" r="17" fill="${c}"/><circle cx="${s * 52 - 5}" cy="-194" r="5" fill="#fff" opacity=".8"/>`).join(''),
    coroa: () => `<path d="M-62 -100L-76 -162L-38 -134L0 -180L38 -134L76 -162L62 -100Q0 -82 -62 -100Z" fill="${OURO}" stroke="${OURO}" stroke-width="7" stroke-linejoin="round"/>` + p('M-62 -112Q0 -94 62 -112L60 -98Q0 -80 -60 -98Z', '#D98A1E') + bola([[-74, -166, 8], [0, -184, 9], [74, -166, 8]], '#FFE9A8') + `<circle cx="0" cy="-122" r="9" fill="#F0304A"/><circle cx="-36" cy="-118" r="6" fill="#38BDF8"/><circle cx="36" cy="-118" r="6" fill="#38BDF8"/>`,
  };
  // [altura da aba, meia largura]: acima da aba o cabelo some; dos lados, para fora do chapéu, ele continua aparecendo
  const ABA = { gorro: [-60, 96], bone: [-60, 94], bonetras: [-62, 94], boina: [-66, 108], chapeu: [-62, 136], palha: [-64, 156], cowboy: [-58, 168], cartola: [-62, 124], turbante: [-66, 104] };
  const SOLTO = ['lenco', 'turbante'];
  /** Quanto o chapéu do jogo sobe para assentar sobre o que a pessoa já usa. */
  const subida = (a) => ({ turbante: 30, lenco: 8 })[completa(a).topo] || 0;

  // ------------------------------------------------------------------ rosto
  const ROSTO = 'M0 -112C60 -112 90 -80 88 -26C87 10 84 38 68 66C54 92 28 104 0 104C-28 104 -54 92 -68 66C-84 38 -87 10 -88 -26C-90 -80 -60 -112 0 -112Z';
  /**
   * O formato entorta o contorno de sempre da testa para baixo, e a barba junto: assim toda barba assenta em todo queixo.
   * Cada linha diz quanto a largura muda na altura 10, 38, 66, 92 e 104; `y`, quanto o queixo desce. Acima dos olhos nada
   * muda, porque é ali que cabelo, óculos e chapéu se apoiam.
   */
  const FORMAS = {
    oval: null,
    redondo: { x: [1.02, 1.05, 1.15, 1.16, 1.25], y: -4 },
    quadrado: { x: [1, 1.03, 1.2, 1.45, 2.1], y: 0 },
    coracao: { x: [1, .93, .78, .55, .3], y: 7 },
    fino: { x: [.96, .905, .87, .84, .84], y: 5 },
    comprido: { x: [.98, .97, .98, 1, 1.1], y: 22 },
    diamante: { x: [1.05, 1.02, .87, .74, .8], y: 3 },
    largo: { x: [1.01, 1.1, 1.35, 1.48, 1.6], y: 8 },
    bochechudo: { x: [1.05, 1.16, 1.24, 1.06, 1.06], y: -5 },
    covinha: { x: [1, 1.03, 1.14, 1.26, 1.45], y: 4 },
  };
  const ALTURAS = [-26, 10, 38, 66, 92, 104];
  function entorta(forma, folga = 0) {
    const f = FORMAS[forma];
    if (!f) return (svg) => svg;
    const l = [1, ...f.x];
    const largura = (y) => { if (y <= -26) return 1; for (let i = 1; i < 6; i++) if (y <= ALTURAS[i]) return l[i - 1] + (l[i] - l[i - 1]) * (y - ALTURAS[i - 1]) / (ALTURAS[i] - ALTURAS[i - 1]); return l[5] + (1 - l[5]) * Math.min(1, (y - 104) / 40); };
    const ponto = (x, y) => `${+(x * (folga ? Math.min(largura(y) + (y > 20 ? folga : 0), 1.42) : largura(y))).toFixed(1)} ${+(y + f.y * Math.max(0, Math.min(1.2, (y - 55) / 49))).toFixed(1)}`;
    // só caminhos de pontos absolutos (M, C, Q, L): são os do contorno e das barbas
    return (svg) => svg.replace(/d="([^"]+)"/g, (tudo, d) => (/[a-zHVAST]/.test(d) ? tudo : `d="${d.replace(/(-?[\d.]+)[ ,]*(-?[\d.]+)/g, (_, x, y) => ponto(+x, +y))}"`));
  }

  function olhoD(tipo, x, s, c, pele, estado) {
    if (estado === 'fechado') return risco(`M${x - 13} 0Q${x} 11 ${x + 13} 0`, TINTA, 7);
    if (estado === 'susto') return `<circle cx="${x}" cy="-2" r="20" fill="#fff"/><circle cx="${x}" cy="-2" r="9.500" fill="${c}"/><circle cx="${x}" cy="-2" r="5" fill="${TINTA}"/>`;
    const brilho = (dx, dy, r) => `<circle cx="${x + dx}" cy="${dy}" r="${r}" fill="#fff"/>`;
    const simples = `<ellipse cx="${x}" cy="0" rx="12" ry="15" fill="${TINTA}"/><ellipse cx="${x}" cy="1.500" rx="8.500" ry="11" fill="${c}"/><ellipse cx="${x}" cy="1" rx="4.600" ry="6.500" fill="${TINTA}"/>${brilho(-4, -5.500, 4)}`;
    const branco = (d, r, y = 0) => `<path d="${d}" transform="translate(${x} 0) scale(${s} 1)" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${(r * .52).toFixed(1)}" fill="${TINTA}"/>${brilho(-3.500, y - 4, 3)}`;
    const linha = (d, w = 6) => `<path d="${d}" transform="translate(${x} 0) scale(${s} 1)" fill="none" stroke="${TINTA}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return {
      redondos: () => simples,
      grandes: () => `<ellipse cx="${x}" cy="0" rx="18.500" ry="20" fill="#fff"/><circle cx="${x}" cy="1" r="12.500" fill="${c}"/><circle cx="${x}" cy="1" r="6.500" fill="${TINTA}"/>${brilho(-5, -5, 4.500)}` + linha('M-17 -10C-10 -22 10 -22 17 -10', 5),
      amendoados: () => branco('M-20 3C-13 -13 10 -15 20 -4C13 13 -10 14 -20 3Z', 10) + linha('M-20 3C-13 -13 10 -15 20 -4'),
      puxados: () => branco('M-20 3C-9 -9 9 -11 21 -5C12 9 -7 11 -20 3Z', 8.500, -.500) + linha('M-20 3C-9 -9 9 -11 22 -6'),
      felizes: () => risco(`M${x - 14} 6Q${x} -16 ${x + 14} 6`, TINTA, 7.5),
      piscada: () => s > 0 ? risco(`M${x - 14} 3Q${x} -9 ${x + 14} 3`, TINTA, 7.5) : simples,
      cilios: () => simples + linha('M8 -13L15 -21M12 -7L21 -13M-11 -8C-6 -17 6 -17 12 -7', 5),
      sono: () => simples + `<path d="M${x - 15} -1V-18H${x + 15}V-1Z" fill="${pele}"/>` + linha('M-14 -1H14', 6),
      pontinhos: () => `<circle cx="${x}" cy="2" r="9" fill="${TINTA}"/><circle cx="${x}" cy="3" r="5.500" fill="${c}"/>${brilho(-3, -1, 2.600)}`,
    }[tipo]();
  }
  const NARIZ = {
    curvo: (v, c) => risco(`M${v - 3} 12Q${v - 10} 26 ${v + 3} 28`, c, 5.5),
    arrebitado: (v, c) => risco(`M${v + 2} 4C${v + 1} 14 ${v - 14} 16 ${v - 12} 23Q${v - 8} 30 ${v + 6} 27`, c, 5.5),
    pontinhos: (v, c) => `<circle cx="${v - 6}" cy="25" r="3.600" fill="${c}"/><circle cx="${v + 6}" cy="25" r="3.600" fill="${c}"/>`,
    pequeno: (v, c) => risco(`M${v - 5} 26Q${v} 30 ${v + 5} 26`, c, 5.5),
    redondo: (v, c, q) => `<ellipse cx="${v}" cy="22" rx="13" ry="11" fill="${q}"/>` + risco(`M${v - 11} 26Q${v} 38 ${v + 11} 26`, c, 5),
    largo: (v, c) => risco(`M${v - 16} 22Q${v - 17} 31 ${v - 7} 29Q${v} 35 ${v + 7} 29Q${v + 17} 31 ${v + 16} 22`, c, 5),
    pontudo: (v, c) => risco(`M${v + 1} -2L${v - 5} 24Q${v - 2} 29 ${v + 4} 27`, c, 5),
    comprido: (v, c, q) => p(`M${v - 5} -6C${v - 6} 12 ${v - 14} 22 ${v - 10} 32C${v - 4} 39 ${v + 7} 38 ${v + 11} 30C${v + 10} 18 ${v + 4} 8 ${v + 5} -6Z`, q) + risco(`M${v - 10} 31Q${v} 41 ${v + 11} 30`, c, 5),
    aquilino: (v, c) => risco(`M${v - 2} -6C${v - 16} 2 ${v - 17} 16 ${v - 12} 27Q${v - 4} 24 ${v + 4} 30`, c, 5.5),
  };
  const BOCA = {
    sorriso: (v) => risco(`M${v - 24} 44Q${v} 68 ${v + 24} 44`, TINTA, 6.5),
    sorrisao: (v) => `<path d="M${v - 28} 42Q${v} 52 ${v + 28} 42Q${v + 24} 76 ${v} 76Q${v - 24} 76 ${v - 28} 42Z" fill="#7A1E36" stroke="${TINTA}" stroke-width="5" stroke-linejoin="round"/><path d="M${v - 23} 45Q${v} 54 ${v + 23} 45L${v + 20} 54Q${v} 62 ${v - 20} 54Z" fill="#fff"/><ellipse cx="${v}" cy="70" rx="11" ry="5" fill="#FF7A8A"/>`,
    lado: (v) => risco(`M${v - 16} 52Q${v + 8} 62 ${v + 24} 42`, TINTA, 6.5),
    dentinhos: (v) => `<path d="M${v - 9} 53h18v13q0 3 -3 3h-3.500q-2.500 0 -2.500 -3q0 3 -2.500 3h-3.500q-3 0 -3 -3Z" fill="#fff" stroke="${TINTA}" stroke-width="2.600"/>` + risco(`M${v - 24} 46Q${v} 62 ${v + 24} 46`, TINTA, 6.5),
    lingua: (v) => `<path d="M${v - 4} 54C${v - 5} 74 ${v + 17} 76 ${v + 17} 53Z" fill="#FF6F86" stroke="${TINTA}" stroke-width="4" stroke-linejoin="round"/>` + risco(`M${v + 6} 58V65`, '#D9455F', 3) + risco(`M${v - 24} 45Q${v} 66 ${v + 24} 45`, TINTA, 6.5),
    surpresa: (v) => `<ellipse cx="${v}" cy="54" rx="11" ry="13" fill="#7A1E36" stroke="${TINTA}" stroke-width="5"/>`,
    batom: (v) => `<path d="M${v - 25} 47C${v - 14} 38 ${v - 6} 38 ${v} 43C${v + 6} 38 ${v + 14} 38 ${v + 25} 47C${v + 14} 68 ${v - 14} 68 ${v - 25} 47Z" fill="#D9365A"/>` + risco(`M${v - 21} 48Q${v} 56 ${v + 21} 48`, '#8E1838', 4) + risco(`M${v - 7} 60h9`, '#fff', 3, .5),
    triste: (v) => risco(`M${v - 20} 60Q${v} 42 ${v + 20} 60`, TINTA, 6.5),
    reta: (v) => risco(`M${v - 16} 53Q${v} 50 ${v + 16} 53`, TINTA, 6.5),
  };
  const BARBAO = 'M-88 -8C-90 60 -62 124 0 124C62 124 90 60 88 -8C78 10 68 24 52 30C34 18 -34 18 -52 30C-68 24 -78 10 -88 -8Z';
  const bigodeD = (v) => `M${v} 38C${v - 14} 22 ${v - 40} 28 ${v - 52} 48C${v - 36} 46 ${v - 16} 54 ${v} 44C${v + 16} 54 ${v + 36} 46 ${v + 52} 48C${v + 40} 28 ${v + 14} 22 ${v} 38Z`;
  // As barbas bem curtas: a pele escurecida mais os fios, recortadas no contorno do rosto.
  const ZONA = 'M-88 -14C-88 60 -56 104 0 104C56 104 88 60 88 -14C85 14 77 33 62 42C50 48 42 42 32 35C18 29 -18 29 -32 35C-42 42 -50 48 -62 42C-77 33 -85 14 -88 -14Z';
  const queixada = (v) => `M${v - 36} 50C${v - 37} 28 ${v - 17} 29 ${v} 33C${v + 17} 29 ${v + 37} 28 ${v + 36} 50C${v + 42} 84 ${v + 26} 104 ${v} 104C${v - 26} 104 ${v - 42} 84 ${v - 36} 50Z`;
  const TIRA = 'M-88 -32C-92 52 -60 110 0 110C60 110 92 52 88 -32L83 -32C80 34 52 88 0 88C-52 88 -80 34 -83 -32Z';
  const fiosFeitos = {};
  /** Fios curtos espalhados dentro de uma forma (só M, C e Z), sempre no mesmo lugar. */
  function fios(d, passo = 9.5, vale = () => true) {
    const chave = d + passo + vale;
    if (fiosFeitos[chave]) return fiosFeitos[chave];
    const n = d.match(/-?[\d.]+/g).map(Number), borda = [];
    for (let i = 2; i < n.length; i += 6) for (let k = 0; k < 10; k++) { const u = k / 10, w = 1 - u; borda.push([0, 1].map((e) => w * w * w * n[i - 2 + e] + 3 * w * w * u * n[i + e] + 3 * w * u * u * n[i + 2 + e] + u * u * u * n[i + 4 + e])); }
    const dentro = (x, y) => borda.reduce((r, [ax, ay], i) => { const [bx, by] = borda[(i + 1) % borda.length]; return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !r : r; }, false);
    const acaso = (k) => { const x = Math.sin(k * 127.1) * 43758.5; return x - Math.floor(x); };
    let r = '', k = 0;
    for (let y = -12, l = 0; y < 106; y += passo * .8, l++) for (let x = -90 + (l % 2) * passo / 2; x < 92; x += passo) {
      k++;
      const a = x + (acaso(k) - .5) * passo * .6, b = y + (acaso(k + 500) - .5) * passo * .5;
      if (dentro(a, b) && dentro(a, b + 3) && vale(a, b)) r += `M${a.toFixed(1)} ${b.toFixed(1)}L${(a * 1.015 + (acaso(k + 900) - .5) * 3).toFixed(1)} ${(b + 5).toFixed(1)}`;
    }
    return (fiosFeitos[chave] = r);
  }
  const FEITAS = ['sombra', 'porfazer', 'falhas', 'fazerbigode', 'fazerqueixo', 'rente', 'degrade'];
  const BARBA = { // [embaixo da boca, por cima da boca]; k: quanto a sombra pesa nesta pele
    sombra: (v, c, e, l, k) => [p(ZONA, c, .17 * k), ''],
    falhas: (v, c, e, l, k) => [p(ZONA, c, .07 * k) + risco(fios(ZONA, 9, (x, y) => y > 18 && Math.hypot(Math.abs(x) - 62, y - 56) > 15 && Math.hypot(Math.abs(x) - 27, y - 80) > 11 && Math.hypot(x, y - 34) > 7), c, 3.4, .75), ''],
    fazerbigode: (v, c, e, l, k) => [BARBA.porfazer(v, c, e, l, k)[0], p(bigodeD(v), c)],
    fazerqueixo: (v, c, e, l, k) => [p(queixada(v), c, .22 * k) + risco(fios(queixada(v), 8.5), c, 3.2, .7), ''],
    rente: (v, c, e, l, k) => [p(ZONA, c, .62) + risco(fios(ZONA, 9), e, 3.2, .75), ''],
    degrade: (v, c, e) => [`<linearGradient id="avg${c.slice(1)}" gradientUnits="userSpaceOnUse" x1="0" y1="-14" x2="0" y2="62"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity=".96"/></linearGradient>` + p(ZONA, `url(#avg${c.slice(1)})`) + risco(fios(ZONA, 10, (x, y) => y < 62), c, 3, .5), ''],
    desenhada: (v, c) => [p(TIRA, c) + BARBA.circulo(v, c)[0], ''],
    contorno: (v, c) => [p(TIRA, c), ''],
    queixo: (v, c) => [p(`M${v - 34} 74C${v - 22} 84 ${v + 22} 84 ${v + 34} 74C${v + 38} 98 ${v + 20} 113 ${v} 113C${v - 20} 113 ${v - 38} 98 ${v - 34} 74Z`, c), ''],
    nenhuma: () => ['', ''],
    porfazer: (v, c, e, l, k) => [p(ZONA, c, .2 * k) + risco(fios(ZONA), c, 3.2, .68), ''],
    fino: (v, c) => ['', risco(`M${v - 4} 38Q${v - 16} 36 ${v - 27} 44M${v + 4} 38Q${v + 16} 36 ${v + 27} 44`, c, 7)],
    mosca: (v, c) => [p(`M${v - 11} 74H${v + 11}Q${v + 10} 98 ${v} 100Q${v - 10} 98 ${v - 11} 74Z`, c), ''],
    circulo: (v, c) => [`<path fill-rule="evenodd" d="M${v - 38} 52C${v - 38} 28 ${v - 18} 28 ${v} 33C${v + 18} 28 ${v + 38} 28 ${v + 38} 52C${v + 40} 88 ${v + 22} 108 ${v} 108C${v - 22} 108 ${v - 40} 88 ${v - 38} 52ZM${v - 26} 50C${v - 24} 72 ${v - 12} 78 ${v} 78C${v + 12} 78 ${v + 24} 72 ${v + 26} 50C${v + 18} 42 ${v - 18} 42 ${v - 26} 50Z" fill="${c}"/>`, ''],
    bigode: (v, c) => ['', p(bigodeD(v), c)],
    bigodao: (v, c) => ['', p(`M${v} 38C${v - 16} 24 ${v - 36} 30 ${v - 48} 42C${v - 58} 50 ${v - 72} 44 ${v - 68} 32C${v - 82} 40 ${v - 74} 60 ${v - 54} 58C${v - 34} 58 ${v - 14} 56 ${v} 46C${v + 14} 56 ${v + 34} 58 ${v + 54} 58C${v + 74} 60 ${v + 82} 40 ${v + 68} 32C${v + 72} 44 ${v + 58} 50 ${v + 48} 42C${v + 36} 30 ${v + 16} 24 ${v} 38Z`, c)],
    cavanhaque: (v, c) => [p(`M${v - 34} 46C${v - 36} 28 ${v - 16} 30 ${v} 34C${v + 16} 30 ${v + 36} 28 ${v + 34} 46C${v + 40} 84 ${v + 24} 118 ${v} 118C${v - 24} 118 ${v - 40} 84 ${v - 34} 46Z`, c), ''],
    costeletas: (v, c) => [p('M-89 -20C-90 20 -80 56 -58 78C-46 74 -46 52 -56 40C-68 28 -74 6 -76 -20ZM89 -20C90 20 80 56 58 78C46 74 46 52 56 40C68 28 74 6 76 -20Z', c), ''],
    curta: (v, c, e) => [p('M-88 -6C-88 52 -60 110 0 110C60 110 88 52 88 -6C80 14 70 28 54 34C36 24 -36 24 -54 34C-70 28 -80 14 -88 -6Z', c) + p('M0 110C60 110 88 52 88 -6C85 2 81 9 77 15C76 64 46 98 0 110Z', e, .6), ''],
    cheia: (v, c, e) => [p(BARBAO, c) + p('M0 124C62 124 90 60 88 -8C84 0 80 8 74 14C74 70 48 106 0 124Z', e, .7), ''],
    longa: (v, c, e, l) => [p('M-88 -8C-94 54 -80 104 -44 140C-30 158 -12 176 0 182C12 176 30 158 44 140C80 104 94 54 88 -8C78 10 68 24 52 30C34 18 -34 18 -52 30C-68 24 -78 10 -88 -8Z', c) + p('M0 182C12 176 30 158 44 140C80 104 94 54 88 -8C84 0 80 8 74 14C78 80 48 130 0 182Z', e, .7) + risco('M-40 90C-34 116 -22 138 -10 152M28 96C24 118 16 134 8 146', l, 6, .5), ''],
  };
  function oculosD(tipo, a, b, c) { // a e b: o meio de cada olho
    const br = (x) => risco(`M${x - 14} -12q4 -8 12 -9`, '#fff', 5, .8), ponte = (r, y = -4) => risco(`M${a + r} ${y}Q${(a + b) / 2} ${y - 8} ${b - r} ${y}`, c, 7), haste = (r, y = -6) => risco(`M${a - r} ${y}L-86 ${y - 4}M${b + r} ${y}L86 ${y - 4}`, c, 6);
    const par = (f) => f(a, 1) + f(b, -1), vidro = 'fill="#fff" fill-opacity=".16"';
    return {
      nenhum: () => '',
      redondo: () => haste(26) + ponte(26) + par((x) => `<circle cx="${x}" cy="0" r="26" ${vidro} stroke="${c}" stroke-width="7"/>${br(x)}`),
      quadrado: () => haste(27) + ponte(27) + par((x) => `<rect x="${x - 27}" y="-22" width="54" height="44" rx="11" ${vidro} stroke="${c}" stroke-width="8"/>${br(x)}`),
      gatinho: () => ponte(24, -6) + par((x, s) => `<path d="M-33 -27C-14 -20 10 -21 25 -14C29 6 18 23 -4 23C-23 23 -31 6 -33 -27Z" transform="translate(${x} 0) scale(${s} 1)" ${vidro} stroke="${c}" stroke-width="8" stroke-linejoin="round"/>${br(x + 2)}`),
      fino: () => haste(25) + ponte(25) + par((x) => `<rect x="${x - 25}" y="-15" width="50" height="31" rx="14" ${vidro} stroke="${c}" stroke-width="4"/>${br(x)}`),
      monoculo: () => `<circle cx="${b}" cy="0" r="28" ${vidro} stroke="${c}" stroke-width="7"/>${br(b)}` + risco(`M${b + 24} 16C${b + 40} 40 ${b + 38} 70 ${b + 26} 92`, c, 4),
      tapaolho: () => risco(`M-86 -58L${b - 20} -20M${b + 22} -22L86 -44`, '#1B1430', 7) + `<path d="M${b - 26} -22Q${b} -30 ${b + 27} -22C${b + 28} 8 ${b + 14} 26 ${b} 26C${b - 14} 26 ${b - 27} 8 ${b - 26} -22Z" fill="#1B1430"/>` + risco(`M${b - 14} -10Q${b - 4} -16 ${b + 6} -15`, '#fff', 4, .3),
      meia: () => haste(27, -12) + ponte(24, -12) + par((x) => `<path d="M${x - 26} -14V-4A26 25 0 0 0 ${x + 26} -4V-14Z" ${vidro}/>` + risco(`M${x - 27} -15H${x + 27}`, c, 10) + `<path d="M${x - 26} -8A26 27 0 0 0 ${x + 26} -8" fill="none" stroke="${c}" stroke-width="2.600" opacity=".7"/>`),
      escuro: () => haste(28, -10) + ponte(24, -10) + par((x) => `<path d="M${x - 29} -19H${x + 29}C${x + 30} 12 ${x + 16} 24 ${x} 24C${x - 16} 24 ${x - 30} 12 ${x - 29} -19Z" fill="#1B1430" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>` + risco(`M${x - 16} -8L${x - 4} 8M${x - 2} -9L${x + 6} 2`, '#fff', 5, .4)),
      aviador: () => haste(28, -12) + risco(`M${a + 22} -14H${b - 22}M${a + 24} -4Q${(a + b) / 2} -12 ${b - 24} -4`, c, 5) + par((x, s) => `<path d="M-28 -16C-10 -20 12 -19 26 -13C29 10 16 30 -6 27C-24 24 -31 4 -28 -16Z" transform="translate(${x} 0) scale(${s} 1)" fill="#4B3A86" fill-opacity=".86" stroke="${c}" stroke-width="5"/>` + risco(`M${x - 14} -6L${x - 5} 9`, '#fff', 5, .45)),
      coracao: () => haste(28, -10) + ponte(22, -6) + par((x) => `<path d="M${x} 26C${x - 36} 4 ${x - 34} -24 ${x - 15} -24C${x - 6} -24 ${x} -17 ${x} -11C${x} -17 ${x + 6} -24 ${x + 15} -24C${x + 34} -24 ${x + 36} 4 ${x} 26Z" fill="${c}" fill-opacity=".5" stroke="${c}" stroke-width="7" stroke-linejoin="round"/>` + risco(`M${x - 17} -10Q${x - 15} -15 ${x - 10} -15`, '#fff', 5, .8)),
    }[tipo]();
  }
  function brincoD(tipo, c, fora = 0) {
    const aro = (x, y, r, w = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`, um = (s) => { const x = s * (92 + fora), ponto = `<circle cx="${x}" cy="30" r="5" fill="${c}"/>`; return { bolinha: `<circle cx="${x}" cy="32" r="9" fill="${c}"/><circle cx="${x - 3}" cy="29" r="3" fill="#fff" opacity=".8"/>`, argola: aro(x, 42, 12), argolao: aro(x, 54, 24),
      gota: ponto + `<path d="M${x} 36C${x + 12} 54 ${x + 11} 68 ${x} 68C${x - 11} 68 ${x - 12} 54 ${x} 36Z" fill="${c}"/><path d="M${x - 5} 56q0 6 4 7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`, perola: ponto + `<circle cx="${x}" cy="46" r="11" fill="#FBF6FF"/><circle cx="${x}" cy="46" r="11" fill="none" stroke="#CFC5E4" stroke-width="2.500"/><circle cx="${x - 4}" cy="42" r="3.500" fill="#fff"/>`,
      estrela: `<path d="M${x} 28l5 11 12 1.500-9 8 2.500 12-10.500-6-10.500 6 2.500-12-9-8 12-1.500Z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`, alargador: `<circle cx="${x}" cy="28" r="11" fill="${esc(c, .55)}"/>` + aro(x, 28, 11, 5.500), pena: ponto + `<path d="M${x} 36C${x + 14} 52 ${x + 12} 80 ${x} 94C${x - 12} 80 ${x - 14} 52 ${x} 36Z" fill="${c}"/>` + risco(`M${x} 44V88`, esc(c, .4), 3) }[tipo]; };
    return tipo === 'nenhum' ? '' : tipo === 'umlado' ? aro(-92 - fora, 42, 12) : um(-1) + um(1);
  }
  /**
   * Os piercings, por cima da barba e por baixo dos óculos. Cada um tem um contorno escuro, para aparecer em qualquer pele.
   * v: o meio do rosto; x: o olho da direita; n: quanto o nariz desce; [bx, by]: onde fica o canto do lábio.
   */
  function piercingD(tipo, v, x, n, [bx, by], c) {
    const e = esc(c, .55), ponto = (a, b, r = 4) => `<circle cx="${a}" cy="${b}" r="${r + 1.6}" fill="${e}"/><circle cx="${a}" cy="${b}" r="${r}" fill="${c}"/><circle cx="${a - r * .3}" cy="${b - r * .35}" r="${(r * .32).toFixed(1)}" fill="#fff" opacity=".85"/>`;
    const fio = (d, w = 3.6) => risco(d, e, w + 3) + risco(d, c, w), halter = (a, b, a2, b2) => fio(`M${a} ${b}L${a2} ${b2}`, 3) + ponto(a, b, 3.8) + ponto(a2, b2, 3.8);
    const tem = {
      nariz: () => ponto(v + 11, 20 + n * .5, 3.8),
      narina: () => fio(`M${v + 8} ${16 + n * .5}A6 6.500 0 1 1 ${v + 7} ${26 + n * .5}`),
      septo: () => fio(`M${v - 5.5} ${29 + n}A6.500 6.500 0 1 0 ${v + 5.5} ${29 + n}`) + ponto(v - 6, 29 + n, 2.8) + ponto(v + 6, 29 + n, 2.8),
      sobrancelha: () => halter(x + 9, -43, x + 12, -22),
      labio: () => fio(`M${bx - 1} ${by - 5}A5.500 6 0 1 1 ${bx - 4} ${by + 5}`),
      labret: () => ponto(v, by + 20, 4.2),
      ponte: () => halter(v - 10, -7, v + 10, -7),
      covinhas: () => ponto(v - 47, 47, 3.8) + ponto(v + 47, 47, 3.8),
    };
    return tipo === 'varios' ? tem.sobrancelha() + tem.septo() + tem.labio() : tem[tipo] ? tem[tipo]() : '';
  }
  /** Os da orelha, junto dos brincos: por baixo do cabelo. */
  function orelhaD(tipo, c) {
    const e = esc(c, .55), aro = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${e}" stroke-width="5.500"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="2.800"/>`;
    if (tipo === 'helice' || tipo === 'varios') return aro(96, -13) + aro(100.5, -1) + (tipo === 'helice' ? aro(-96, -13) : '');
    if (tipo !== 'transversal') return '';
    return risco('M86 -15L104 8', e, 6.5) + risco('M86 -15L104 8', c, 3.5) + [[86, -15], [104, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.800" fill="${e}"/><circle cx="${x}" cy="${y}" r="4.200" fill="${c}"/>`).join('');
  }

  // ------------------------------------------------------------------ tatuagens: desenhos simples, num quadro de -1 a 1
  const DESENHOS = {
    coracao: (c) => p('M0 .95C-1.500 -.05 -1.050 -1 -.48 -.95C-.2 -.93 -.05 -.72 0 -.5C.05 -.72 .2 -.93 .48 -.95C1.050 -1 1.500 -.05 0 .95Z', c),
    estrela: (c) => p('M0 -1L.27 -.33L.97 -.3L.42 .14L.6 .82L0 .43L-.6 .82L-.42 .14L-.97 -.3L-.27 -.33Z', c),
    raio: (c) => p('M.35 -1.050L-.7 .18H-.05L-.35 1.050L.7 -.2H.05Z', c),
    lua: (c) => p('M.25 -1A1 1 0 1 0 .95 .45A.85 .85 0 0 1 .25 -1Z', c),
    flor: (c) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-.58" rx=".36" ry=".44" fill="${c}" transform="rotate(${a})"/>`).join(''),
    folha: (c) => risco('M0 1.050V-.5', c, .17) + `<ellipse cx="0" cy="-.78" rx=".17" ry=".34" fill="${c}"/>` + [.55, .08, -.36].map((y) => [-1, 1].map((l) => `<ellipse cx="${l * .34}" cy="${y - .14}" rx=".36" ry=".16" fill="${c}" transform="rotate(${l * -38} ${l * .34} ${y - .14})"/>`).join('')).join(''),
    ancora: (c) => `<circle cx="0" cy="-.78" r=".22" fill="none" stroke="${c}" stroke-width=".2"/>` + risco('M0 -.55V.85M-.45 -.25H.45M-.85 .2Q-.7 .85 0 .9Q.7 .85 .85 .2', c, .24),
  };
  const carimbo = (d, x, y, k, c, g = 0) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${k})">${DESENHOS[d](c)}</g>`;
  /** A tinta clareia nas peles escuras, para o desenho aparecer em todas. */
  const tinta = (a) => { const c = corDe('corTatuagem', a.corTatuagem), pele = corDe('pele', a.pele), k = +a.pele.slice(1); return a.corTatuagem === 'preto' ? (k >= 8 ? cla(pele, .52) : c) : k >= 7 ? cla(c, .45) : c; };
  /** No braço, de 0 (ombro) a 14 (pulso). A manga curta cobre até uns 7, então o principal fica embaixo. */
  const NO_BRACO = {
    coracao: (c) => carimbo('coracao', 0, 10.6, 2.7, c),
    estrelas: (c) => carimbo('estrela', -.6, 9.6, 2.4, c) + carimbo('estrela', 2, 13, 1.3, c) + carimbo('estrela', 1.5, 5, 1.5, c),
    raio: (c) => carimbo('raio', 0, 10.3, 3.1, c),
    lua: (c) => carimbo('lua', -.3, 10.4, 2.5, c),
    flor: (c) => carimbo('flor', 0, 10.4, 2.9, c),
    ramo: (c) => carimbo('folha', 0, 10.5, 3.2, c) + carimbo('folha', 0, 3.8, 2.9, c),
    ancora: (c) => carimbo('ancora', 0, 10.4, 2.9, c),
    ondas: (c) => risco('M-4 8.800Q-2 7.200 0 8.800T4 8.800M-4 11Q-2 9.400 0 11T4 11M-4 13.200Q-2 11.600 0 13.200T4 13.200', c, .95),
    faixas: (c) => risco('M-3.500 9H3.500M-3.500 12.800H3.500', c, 1.5) + risco('M-3.900 10.900H3.900', c, .6),
    cobra: (c) => risco('M-2.200 1.500Q3.600 2.500 2 5Q-3.800 6.200 -2 8.700Q3.600 9.500 2.300 11.600Q.6 13.200 -1.900 12.600', c, 1.5) + `<circle cx="-2.200" cy="12.500" r="1.400" fill="${c}"/>`,
    fechado: (c) => risco('M-3.900 1L-2 3L0 1L2 3L3.900 1M-3.900 13.300H3.900', c, 1) + risco('M-3.900 7.900H3.900', c, .8) + carimbo('flor', 0, 5.4, 1.9, c) + carimbo('estrela', -2.100, 10.500, 1.6, c) + carimbo('lua', 2, 10.600, 1.6, c),
  };
  /** Na bochecha, do lado em que não ficam a pinta, a cicatriz e o curativo. */
  const NO_ROSTO = (tipo, v, c) => (tipo === 'nenhuma' ? '' : tipo === 'tracos' ? risco(`M${v - 66} 21H${v - 46}M${v - 64} 31H${v - 47}M${v + 46} 21H${v + 66}M${v + 47} 31H${v + 64}`, c, 5.5) : carimbo(tipo, v - 57, 24, 10.5, c));

  const SOBR = { normal: (s, x, c) => [`M${x - 14} -27Q${x} -37 ${x + 14} -27`, c, 7], grossa: (s, x, c) => [`M${x - 15} -28Q${x} -37 ${x + 15} -28`, c, 13], fina: (s, x, c) => [`M${x - 15} -27Q${x} -39 ${x + 15} -27`, c, 4], arqueada: (s, x, c) => [`M${x - s * 15} -25Q${x + s * 6} -48 ${x + s * 17} -28`, c, 7], reta: (s, x, c) => [`M${x - 15} -30H${x + 15}`, c, 8], brava: (s, x, c) => [`M${x - s * 16} -22Q${x} -28 ${x + s * 15} -36`, c, 8], preocupada: (s, x, c) => [`M${x - s * 15} -38Q${x} -34 ${x + s * 16} -24`, c, 7] };

  /** A cabeça. ox: distância dos olhos ao meio; olho: 'fechado' | 'susto'; boca: 'o' | 'reta'; limpa: só o disfarce, para o zíper. */
  function cabeca(av, { ox = 33, olho = '', boca = '', vira = 6, limpa = false, chapeu = false } = {}) {
    const a = completa(av), pele = corDe('pele', a.pele), p2 = esc(pele, .2), v = limpa ? 0 : vira, cab = corDe('corCabelo', a.corCabelo), ce = esc(cab, .3), cl = cla(cab, .28), escura = ['p7', 'p8', 'p9', 'p10'].includes(a.pele);
    const acess = chapeu && !SOLTO.includes(a.topo) ? 'nada' : a.topo, lenco = acess === 'lenco', corA = corDe('corTopo', a.corTopo), aba = lenco ? null : chapeu && !(acess === 'turbante') ? [-62, 97] : ABA[acess] || null;
    let [tras, frente] = lenco ? ['', ''] : CABELOS[a.cabelo](cab, ce, cl);
    if (aba) {
      const [y, m] = a.cabelo === 'coques' ? [aba[0], 200] : aba, id = `av${-y}x${m}`, k = `<clipPath id="${id}"><path d="M-260 260V${y - 58}H${-m - 78}C${-m - 44} ${y - 54} ${-m - 14} ${y - 34} ${-m} ${y}H${m}C${m + 14} ${y - 34} ${m + 44} ${y - 54} ${m + 78} ${y - 58}H260V260Z"/></clipPath>`; tras = tras && `${k}<g clip-path="url(#${id})">${tras}</g>`;
      frente = frente && !['careca', 'calvo'].includes(a.cabelo) ? `${k}<g clip-path="url(#${id})">${frente}</g>` : '';
    }
    const contorno = entorta(a.rosto), X = (s) => s * ox + v, sombraN = esc(pele, .42), barbaC = FEITAS.includes(a.barba) ? esc(cab, .1) : cab, [b0, b1] = BARBA[a.barba](v, barbaC, ce, cl, escura ? 1.8 : 1), barbudo = ['curta', 'cheia', 'longa', 'cavanhaque', 'rente', 'degrade'].includes(a.barba);
    const sobr = ['branco', 'platinado', 'grisalho'].includes(a.corCabelo) ? esc(cab, .45) : esc(cab, .22), sob = a.sobrancelha === 'sem' ? '' : [-1, 1].map((s) => { const [d, c, w] = SOBR[a.sobrancelha](s, X(s), sobr); return olho === 'susto' ? `<g transform="translate(0 -8)">${risco(d, c, w)}</g>` : risco(d, c, w); }).join('');
    const bocaD = limpa ? '' : boca === 'o' ? `<ellipse cx="${v}" cy="56" rx="11" ry="14" fill="${barbudo ? '#5A1428' : TINTA}"/>` : barbudo && !['sorrisao', 'lingua', 'surpresa', 'batom'].includes(a.boca) ? (['reta', 'triste'].includes(a.boca) || boca === 'reta' ? risco(`M${v - 14} 53H${v + 14}`, '#fff', 7) : `<path d="M${v - 24} 43Q${v} 72 ${v + 24} 43Q${v} 52 ${v - 24} 43Z" fill="#fff" stroke="#3A1420" stroke-width="4" stroke-linejoin="round"/>`) : boca === 'reta' ? BOCA.reta(v) : a.boca === 'sorriso' && ['p8', 'p9', 'p10'].includes(a.pele) ? `<path d="M${v - 25} 43Q${v} 72 ${v + 25} 43Q${v} 54 ${v - 25} 43Z" fill="#fff" stroke="${TINTA}" stroke-width="4.500" stroke-linejoin="round"/>` : BOCA[a.boca](v);
    const det = { nenhuma: '', curativo: `<g transform="translate(${v + 52} 24) rotate(-24)"><rect x="-21" y="-8.500" width="42" height="17" rx="8" fill="#F7C9A0" stroke="${esc(pele, .34)}" stroke-width="2"/><rect x="-8" y="-8.500" width="16" height="17" fill="#E9A877"/><circle cx="-3" cy="-3" r="1.500" fill="#B06D3E"/><circle cx="3" cy="3" r="1.500" fill="#B06D3E"/></g>`, sardas: [[-60, 14], [-48, 20], [-56, 26], [50, 14], [62, 20], [54, 26]].map(([x, y]) => `<circle cx="${x + v}" cy="${y}" r="3.200" fill="${esc(pele, .34)}"/>`).join(''), pinta: `<circle cx="${v + 34}" cy="40" r="5" fill="${esc(pele, .62)}"/>`, rugas: risco(`M${v - 66} 6l-9 -5M${v - 66} 15l-10 3M${v + 66} 6l9 -5M${v + 66} 15l10 3`, esc(pele, .3), 4), cicatriz: risco(`M${v + 46} -40L${v + 58} 22M${v + 44} -14l16 -4M${v + 48} 4l16 -4`, esc(pele, .36), 4.5), coradas: '' }[a.marcas];
    const labioEm = [v, 0].map((k, i) => k + ({ sorrisao: [17, 68], lado: [12, 55], reta: [12, 53], lingua: [-14, 56], surpresa: [9, 63], batom: [13, 60], triste: [13, 51], dentinhos: [15, 56] }[a.boca] || [15, 55])[i]);
    const cora = a.marcas === 'coradas' ? .72 : escura ? .3 : .42, orelha = lenco ? '' : p('M-84 -14C-104 -22 -108 14 -90 26C-82 30 -78 24 -78 16Z', p2) + p('M84 -14C104 -22 108 14 90 26C82 30 78 24 78 16Z', p2);
    const acD = CHAPEUS[acess](corA);
    return `<g>${tras}${orelha}${lenco ? '' : orelhaD(a.piercing, corDe('corPiercing', a.corPiercing)) + brincoD(a.brincos, corDe('corBrinco', a.corBrinco), { bochechudo: 7, largo: 4, redondo: 2 }[a.rosto])}${contorno(p(ROSTO, pele) + p('M0 104C28 104 54 92 68 66C84 38 87 10 88 -26C88 -56 80 -78 68 -92C74 -36 72 54 0 104Z', p2, .7))}${a.rosto === 'covinha' && !barbudo ? risco(`M${v} 90V99`, esc(pele, .3), 5) : ''}${FEITAS.includes(a.barba) ? `<clipPath id="avr-${a.rosto}">${contorno(`<path d="${ROSTO}"/>`)}</clipPath><g clip-path="url(#avr-${a.rosto})">${contorno(b0)}</g>` : entorta(a.rosto, .05)(b0)}
      <ellipse cx="${v - 54}" cy="28" rx="${a.marcas === 'coradas' ? 15 : 13}" ry="${a.marcas === 'coradas' ? 10 : 8}" fill="#FF6B6B" opacity="${cora}"/><ellipse cx="${v + 54}" cy="28" rx="${a.marcas === 'coradas' ? 15 : 13}" ry="${a.marcas === 'coradas' ? 10 : 8}" fill="#FF6B6B" opacity="${cora}"/>${det}${limpa ? '' : NO_ROSTO(a.tatuagemRosto, v, tinta(a))}
      ${lenco ? acD : ''}${limpa ? '' : NARIZ[a.nariz](v, sombraN, p2)}${olhoD(a.olhos, X(-1), -1, corDe('corOlhos', a.corOlhos), pele, olho)}${olhoD(a.olhos, X(1), 1, corDe('corOlhos', a.corOlhos), pele, olho)}${sob}
      ${bocaD}${limpa ? '' : b1 + piercingD(a.piercing, v, X(1), { redondo: 6, comprido: 9, largo: 4, aquilino: 1, pontudo: 1 }[a.nariz] || 0, labioEm, corDe('corPiercing', a.corPiercing))}${frente}${oculosD(a.oculos, X(-1), X(1), corDe('corOculos', a.corOculos))}${lenco ? '' : acD}</g>`;
  }

  // ------------------------------------------------------------------ o corpo: pés no zero, uns 98 de altura. Cada roupa dá as três partes.
  /** Onde cada parte se prende. Parado, um lado é o espelho do outro: os pés apontam para fora e os braços caem iguais. */
  const LUGAR = { braco: [16, -45], perna: [7.6, -20], cabeca: [0, -72] };
  const TRONCO = 'M-18 -17C-21 -40 -17 -52 0 -52C17 -52 21 -40 18 -17Q0 -11 -18 -17Z';
  const LADO = 'M4 -52C18 -51 21 -40 18 -17Q12 -15 6 -14C12 -30 12 -42 4 -52Z'; // a sombra
  const linhaR = (d, c, w = 1.6, o = 1) => risco(d, c, w, o);
  /** Recorta um enfeite (listra, xadrez, flor) na forma do tronco. */
  const noTronco = (d) => `<clipPath id="avtronco"><path d="${TRONCO}"/></clipPath><g clip-path="url(#avtronco)">${d}</g>`;
  const gola = (c) => `<path d="M-13.500 -50C-10 -42 10 -42 13.500 -50C11 -56 -11 -56 -13.500 -50Z" fill="${c}"/>`;
  const decote = (pele, c) => `<path d="M-10 -51C-7 -43.500 7 -43.500 10 -51C8 -55 -8 -55 -10 -51Z" fill="${pele}"/>` + linhaR('M-10.500 -50.500C-7 -42.500 7 -42.500 10.500 -50.500', c, 2.2);
  const colarinho = (c, s) => `<path d="M-12 -52L-9.500 -41.500L0 -47.500L9.500 -41.500L12 -52Q0 -57 -12 -52Z" fill="${c}"/>` + linhaR('M-12 -51L-9.500 -41.500L0 -47.500L9.500 -41.500L12 -51', s, 1.2);
  const botoes = (c, ys = [-40, -33.5, -27, -20.5]) => bola(ys.map((y) => [0, y, 1.3]), c);
  const claro = (c) => [1, 3, 5].reduce((t, i, k) => t + parseInt(c.slice(i, i + 2), 16) * [.3, .59, .11][k], 0) > 165;

  /** Os braços: até onde vai a manga, e a mão. */
  const manga = (c, s, pele, ate = 13.5, punho = true) => (ate < 13 ? linhaR('M0 0V14', pele, 8.6) + '<!--tatuagem-->' : '') + `<path d="M0 0V${ate}" stroke="${c}" stroke-width="10.500" stroke-linecap="${ate < 13 ? 'butt' : 'round'}"/>` + (ate < 13 ? `<circle r="5.250" fill="${c}"/>` : '') + (punho ? `<path d="M-4.600 ${ate}h9.200" stroke="${s}" stroke-width="${ate < 13 ? 2.4 : 3.6}" stroke-linecap="round"/>` : '') + (ate < 13 ? '' : linhaR('M2.400 1V7.500', cla(c, .32), 2.2, .6)) + `<circle cy="19" r="5" fill="${pele}"/>`;

  /** O tênis, apontando para a direita. Os dois pés cabem lado a lado, sem um subir no outro. */
  const sapato = (claro = '#FFF8EA', sola = '#B9AEDD') => '<path d="M-5.300 13.500C-5.300 9.500 4.600 9.500 5.200 13C7.600 13.800 8 17.500 7.200 20H-5.300Z" fill="' + claro + '"/><path d="M-5.300 18.200H7.500L7.200 20.500H-5.300Z" fill="' + sola + '"/><path d="M.6 13.800l3 1.200" stroke="' + sola + '" stroke-width="1.500" stroke-linecap="round"/>';
  /** O pé, apontando para a direita: de -5.4 a 7.6 de largura, com a sola em 20.5. c: a cor; e: a sola e a sombra; f: o detalhe claro. */
  const PE = 'M-4.900 14C-4.900 10.500 4 10.500 4.600 13.600C6.800 14.600 7.300 17 7 19H-4.900Z';
  const pezinho = (pele) => p(PE, pele);
  const SAPATOS = {
    tenis: ({ c, e }) => sapato(c, e),
    canoalto: ({ c, e, f }) => p('M-5.300 7.500H4.300L4.700 13C7.600 13.800 8 17.500 7.200 20H-5.300Z', c) + p('M4.100 13.300C7.400 13.600 8 17.200 7.400 18.600H3.600C3.300 16.500 3.300 14.800 4.100 13.300Z', f) + `<path d="M-5.300 18.200H7.500L7.200 20.500H-5.300Z" fill="${f}"/>` + linhaR('M-5 18.300H7.300', e, .8) + linhaR('M1.200 9.500H4M1.200 11.700H4.200M1.600 13.900H4.400', f, 1),
    corrida: ({ c, e, f }) => p('M-5.300 12.500C-5 10 -3 11.800 -1 11.800C1 11.800 3 10.800 4.600 12.600C7.400 14 8.400 16.500 7.400 18.500H-5.300Z', c) + linhaR('M-3.700 14L-1.700 16.300L.3 14L2.300 16.300L4.300 14.300', f, 1.4) + `<path d="M-5.600 17.600H7.800C8 19 7.600 20.500 6.600 20.500H-4.600C-5.400 20.500 -5.800 19 -5.600 17.600Z" fill="${f}"/>` + linhaR('M-4.800 20H6.600', e, 1.1),
    bota: ({ c, e, l }) => p('M-5.600 7H5L5.200 13C7.800 13.800 8.200 17 7.500 19H-5.600Z', c) + linhaR('M-5 8H4.400', e, 1.8) + linhaR('M2 10.800H4.800M2 13H5', l, 1) + `<path d="M-5.700 18.200H7.700L7.500 20.500H1L.4 19.700H-1.600L-2 20.500H-5.700Z" fill="${e}"/>`,
    galocha: ({ c, e, l }) => p('M-5.900 6H5.300L5.200 13.400C7.800 14 8.200 17.600 7.400 20.500H-5.600Z', c) + linhaR('M-5 6.800H4.500', l, 2) + linhaR('M-3.200 10V15', l, 1.7, .9) + linhaR('M-5 19.900H7', e, 1.5),
    social: ({ c, e, l }) => p('M-5 13C-4.500 11.300 1.500 11.300 3 13.300C5 14.200 8 15.500 7.500 18.800H-5.200Z', c) + linhaR('M1 14.500Q3.500 14.500 5.200 16', l, 1.3) + `<path d="M-5.300 18.400H7.600L7.300 19.500H-1.500L-1.700 20.500H-5.300Z" fill="${e}"/>`,
    sapatilha: ({ c, e, f, pele }) => pezinho(pele) + p('M-5.100 15.300C-3.500 17 1 17 3 14.600C6 14.600 7.700 16.800 7.200 19.500H-5.100Z', c) + linhaR('M-4.700 13.600Q0 15.300 3.600 12.800', c, 1.5) + bola([[4.900, 16, 1.25]], f) + linhaR('M-4.800 19.800H6.900', e, 1.3),
    chinelo: ({ c, e, pele }) => pezinho(pele) + linhaR('M-2.500 15.200Q1.500 14.300 4.800 17.800M2.300 14Q4.200 15.200 4.800 17.800', c, 1.6) + `<rect x="-5.500" y="18.300" width="13.200" height="2.200" rx="1.100" fill="${c}"/>` + linhaR('M-4.700 20.100H6.900', e, .8),
    sandalia: ({ c, e, pele }) => pezinho(pele) + linhaR('M-4.400 13.400Q0 15 4 13M-1.500 18.300L1.500 14.300M3.200 18.300Q4 16.300 6 15.300', c, 1.8) + `<rect x="-5.500" y="18.200" width="13.200" height="2.300" rx="1.100" fill="${e}"/>`,
    patins: ({ c, e, f }) => p('M-5.300 6.500H4.500L4.800 11C7.300 11.600 7.800 14 7.300 16.300H-5.300Z', c) + linhaR('M1.300 8.300H4M1.300 10.300H4.300', f, 1) + linhaR('M-5 16.500H7.200', e, 1.6) + [-3.3, 1.1, 5.5].map((x) => `<circle cx="${x}" cy="18.700" r="1.900" fill="${f}"/><circle cx="${x}" cy="18.700" r=".7" fill="${e}"/>`).join(''),
    pantufa: ({ c, e, f }) => `<ellipse cx="0" cy="9.800" rx="1.500" ry="3.600" transform="rotate(-16 0 9.800)" fill="${c}"/><ellipse cx="3.800" cy="9.800" rx="1.500" ry="3.600" transform="rotate(14 3.800 9.800)" fill="${c}"/>` + linhaR('M.2 8.500V11M3.700 8.500V11', '#F7A8C9', 1.1) + p('M-5.500 16C-5.700 11.500 -1 11 2 11.600C6.500 11.800 8.400 15.500 7.500 20.500H-5.300C-5.900 19 -5.700 17.500 -5.500 16Z', c) + bola([[1.500, 15.300, .9], [5, 15.300, .9]], claro(c) ? TINTA : '#fff') + bola([[3.300, 16.900, .9]], '#F7A8C9') + linhaR('M-4.800 19.900H6.900', e, 1.1),
    descalco: ({ pele }) => p('M-4.900 14C-4.900 10.500 4 10.500 4.600 13.600C7 14.800 7.900 17.800 7.300 20.500H-4.900Z', pele) + linhaR('M4.300 18.600V20.300M6 18.800V20.300M2.600 18.800V20.300', esc(pele, .25), .8),
  };
  const cano = (c, ate = 11) => `<path d="M0 0V${ate}" stroke="${c}" stroke-width="11" stroke-linecap="${ate < 11 ? 'butt' : 'round'}"/>`;
  const CALCAS = { // t: o calçado
    calca: (c, e, pele, t) => cano(c) + t,
    bermuda: (c, e, pele, t) => linhaR('M0 4V13', pele, 8) + cano(c, 6) + linhaR('M-4.700 6H4.700', e, 1.6) + t,
    saia: (c, e, pele, t) => linhaR('M0 0V13', pele, 8) + t,
    rasgada: (c, e, pele, t) => cano(c) + `<path d="M-3.500 5.500Q0 4 3.500 5.200L3 9Q0 10 -3 8.800Z" fill="${pele}"/>` + linhaR('M-3.700 7.200H3.500', cla(c, .7), .9) + t,
    listra: (c, e, pele, t) => cano(c) + linhaR('M3.800 -2V11.500', claro(c) ? e : '#FFF8EA', 1.7) + t,
    moletom: (c, e, pele, t) => cano(c, 9) + t + linhaR('M-3.900 9.200H3.900', e, 3),
  };
  const SAIA = (c, e) => `<path d="M-16.500 -21H16.500L20.300 -10.500Q0 -6.500 -20.300 -10.500Z" fill="${c}"/><path d="M8 -21H16.500L20.300 -10.500Q16 -9.400 11 -8.900Z" fill="${e}" opacity=".6"/>` + linhaR('M-7.500 -18L-9 -10.300M0 -17V-9.500M7.500 -18L9 -10.300', e, 1.1, .8);

  /** O que se veste em cima: tronco e braços. `calca`: a cor que a peça impõe às pernas; `saia`: já cobre as pernas. */
  const ROUPAS = {
    moletom: ({ c, s, l, e, pele }) => ({ tronco: p(TRONCO, c) + p(LADO, s) + `<path d="M-10 -28H10L12.500 -18Q0 -14 -12.500 -18Z" fill="${s}" opacity=".75"/>` + gola(e) + linhaR('M-4 -44.500V-37M4 -44.500V-36', claro(c) ? e : '#FFF6E2', 1.9), braco: manga(c, s, pele) }),
    camiseta: ({ c, s, l, e, pele }) => ({ tronco: p(TRONCO, c) + p(LADO, s) + decote(pele, e), braco: manga(c, s, pele, 7) }),
    listrada: ({ c, s, l, e, pele }) => { const f = claro(c) ? '#33284F' : '#FFF6E2'; return { tronco: p(TRONCO, c) + noTronco([-41, -33, -25, -17].map((y) => linhaR(`M-22 ${y}Q0 ${y + 4} 22 ${y}`, f, 3.4)).join('')) + p(LADO, s, .55) + decote(pele, e), braco: manga(c, s, pele) + linhaR('M-3.900 3.500H3.900M-3.900 9H3.900', f, 2.6) }; },
    regata: ({ c, s, l, e, pele }) => ({ tronco: p(TRONCO, pele) + `<path d="M-18 -17C-19.500 -29 -19 -36 -15.500 -40C-12.500 -43.500 -12 -47 -11.500 -51H-7C-6.500 -42 6.500 -42 7 -51H11.500C12 -47 12.500 -43.500 15.500 -40C19 -36 19.500 -29 18 -17Q0 -11 -18 -17Z" fill="${c}"/><path d="M15.500 -40C19 -36 19.500 -29 18 -17Q12 -15 6 -14C10 -24 11.500 -33 11 -43Z" fill="${s}"/>` + linhaR('M-7 -50.500C-6.500 -41.500 6.500 -41.500 7 -50.500', e, 1.5), braco: linhaR('M0 0V14', pele, 8.8) + '<!--tatuagem-->' + `<circle cy="19" r="5" fill="${pele}"/>` }),
    camisa: ({ c, s, l, e, pele }) => ({ tronco: p(TRONCO, c) + p(LADO, s) + linhaR('M0 -47V-14.500', e, 1.2, .8) + botoes(claro(c) ? e : '#FFF6E2') + `<path d="M-7.500 -50Q0 -44 7.500 -50L0 -46.500Z" fill="${pele}"/>` + colarinho(l, e), braco: manga(c, l, pele) }),
    xadrez: ({ c, s, l, e, pele }) => ({ tronco: p(TRONCO, c) + noTronco(linhaR('M-12 -54V-10M12 -54V-10M-22 -39H22M-22 -25H22', e, 4.6, .55) + linhaR('M-6 -54V-10M6 -54V-10M-22 -32H22M-22 -18H22', claro(c) ? '#fff' : '#FFF6E2', 1.2, .75)) + p(LADO, s, .5) + linhaR('M0 -47V-14.500', e, 1.3) + botoes('#FFF6E2') + colarinho(c, e), braco: manga(c, e, pele) + linhaR('M-3.400 5H3.400', e, 3.6, .55) + linhaR('M-1 -2V11', '#FFF6E2', 1, .7) }),
    florida: ({ c, s, l, e, pele }) => { const flor = (x, y, r, f) => `<g transform="translate(${x} ${y}) scale(${r})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-2.600" rx="1.900" ry="2.500" fill="${f}" transform="rotate(${a})"/>`).join('')}<circle r="1.500" fill="${OURO}"/></g>`, f = claro(c) ? '#EF5B7A' : '#FFF6E2', folha = claro(c) ? '#3FA45B' : l; return { tronco: p(TRONCO, c) + p(LADO, s) + noTronco(linhaR('M-15 -34L-10 -37M13 -26L17 -30M-3 -18L2 -21M8 -44L12 -46', folha, 2.6) + flor(-11, -41, 1, f) + flor(9.5, -35, 1.1, f) + flor(-8.5, -25, 1.15, f) + flor(12, -19, 1, f)) + linhaR('M0 -46V-14.500', e, 1.1, .7) + `<path d="M-9 -52L0 -39L9 -52Q0 -56 -9 -52Z" fill="${pele}"/>` + `<path d="M-12.500 -51.500L-8.500 -40L0 -40L-9 -52.500ZM12.500 -51.500L8.500 -40L0 -40L9 -52.500Z" fill="${l}"/>`, braco: manga(c, s, pele, 7) + flor(.5, 3, .8, f) }; },
    jaqueta: ({ c, s, l, e, pele }) => ({ tronco: p(TRONCO, '#FFF6E2') + `<path d="M-7 -51C-6 -46 6 -46 7 -51C5 -54 -5 -54 -7 -51Z" fill="${pele}"/>` + `<path d="M-18 -17C-21 -40 -17 -52 -4 -52C-9 -42 -9 -28 -6.500 -13.300Q-13 -14.500 -18 -17Z" fill="${c}"/><path d="M18 -17C21 -40 17 -52 4 -52C9 -42 9 -28 6.500 -13.300Q13 -14.500 18 -17Z" fill="${s}"/>` + linhaR('M-4.500 -51C-9 -42 -9 -28 -6.500 -14M4.500 -51C9 -42 9 -28 6.500 -14', '#E3E0EE', 1.3) + linhaR('M-16 -27L-12 -24.500M16 -27L12 -24.500', e, 1.6) + `<path d="M-14 -50.500L-8.300 -42L-4 -51.500Q-9 -55 -14 -50.500ZM14 -50.500L8.300 -42L4 -51.500Q9 -55 14 -50.500Z" fill="${e}"/>`, braco: manga(c, e, pele) }),
    sueter: ({ c, s, l, e, pele }) => { const f = claro(c) ? '#D23A50' : '#FFF6E2'; return { tronco: p(TRONCO, c) + noTronco(linhaR('M-22 -37Q0 -33 22 -37M-22 -25Q0 -21 22 -25', f, 1.6) + [-15, -7.5, 0, 7.5, 15].map((x) => `<path d="M${x} ${-33.500 + (15 - Math.abs(x)) * .13}l3 4 -3 4 -3 -4Z" fill="${f}"/>`).join('')) + p(LADO, s, .5) + `<path d="M-12 -51C-9 -44 9 -44 12 -51L11.500 -55Q0 -58 -11.500 -55Z" fill="${e}"/>`, braco: manga(c, e, pele) + linhaR('M-4.300 5.500H4.300', f, 1.8) }; },
    time: ({ c, s, l, e, pele }) => { const f = claro(c) ? '#33284F' : '#FFF6E2'; return { tronco: p(TRONCO, c) + p(LADO, s) + noTronco(linhaR('M-17.500 -50V-12M17.500 -50V-12', f, 2.6)) + `<path d="M-9 -51.500L0 -42.500L9 -51.500Q0 -55 -9 -51.500Z" fill="${pele}"/>` + linhaR('M-9.500 -51.500L0 -42.500L9.500 -51.500', f, 2) + linhaR('M-5.500 -34L-3 -36V-23.500', f, 3) + `<rect x="1.200" y="-36" width="7" height="12.500" rx="3.500" fill="none" stroke="${f}" stroke-width="2.800"/>`, braco: manga(c, f, pele, 7) }; },
    terno: ({ c, s, l, e, pele }) => ({ tronco: p(TRONCO, c) + p(LADO, s) + `<path d="M-9 -52L0 -27L9 -52Q0 -56 -9 -52Z" fill="#FFFDF6"/><path d="M-2.600 -47.500H2.600L1.700 -44.500L3.200 -33L0 -28.500L-3.200 -33L-1.700 -44.500Z" fill="${claro(c) ? '#B23A4E' : '#E5484D'}"/><path d="M-12.500 -52L-13 -42L-9.500 -40.500L-11 -38.500L0 -25.500L-7 -52ZM12.500 -52L13 -42L9.500 -40.500L11 -38.500L0 -25.500L7 -52Z" fill="${e}"/>` + linhaR('M0 -25.500V-14.500', e, 1.2) + botoes(claro(c) ? e : '#FFF6E2', [-21.5]) + linhaR('M9 -33.500h4.500', '#FFFDF6', 2.2), braco: manga(c, '#FFFDF6', pele) }),
    jardineira: ({ c, s, l, e, pele }) => ({ calca: c, tronco: p(TRONCO, '#FFF6E2') + noTronco([-45, -39, -33].map((y) => linhaR(`M-22 ${y}Q0 ${y + 3} 22 ${y}`, '#E5686B', 2)).join('')) + `<path d="M-9 -51C-6.500 -45 6.500 -45 9 -51C7 -55 -7 -55 -9 -51Z" fill="${pele}"/>` + `<path d="M-18.300 -28C-15 -27.500 -12 -29 -11 -38.500H11C12 -29 15 -27.500 18.300 -28L18 -17Q0 -11 -18 -17Z" fill="${c}"/><path d="M7 -38.500H11C12 -29 15 -27.500 18.300 -28L18 -17Q12 -15 6 -14C8.500 -22 9 -30 7 -38.500Z" fill="${s}"/>` + linhaR('M-9 -37.500L-12.500 -50M9 -37.500L12.500 -50', c, 3.6) + bola([[-9, -36.5, 1.7], [9, -36.5, 1.7]], OURO) + `<path d="M-5.500 -33H5.500V-28Q0 -23.500 -5.500 -28Z" fill="${e}" opacity=".75"/>`, braco: manga('#FFF6E2', '#E5686B', pele, 7) }),
    vestido: ({ c, s, l, e, pele }) => ({ saia: true, tronco: `<path d="M-13.500 -30C-19 -45 -16 -52 0 -52C16 -52 19 -45 13.500 -30C15 -24 20 -15 23 -8Q0 -2.500 -23 -8C-20 -15 -15 -24 -13.500 -30Z" fill="${c}"/><path d="M5 -52C17 -51 18.500 -44 13.500 -30C15 -24 20 -15 23 -8Q17 -6.200 11 -5.700C10.500 -17 12 -38 5 -52Z" fill="${s}"/>` + linhaR('M-6 -23L-9.500 -8.500M3 -22L3.500 -7.500', e, 1.2, .7) + linhaR('M-13.300 -29.500Q0 -26 13.300 -29.500', claro(c) ? '#EF5B7A' : '#FFF6E2', 2.8) + linhaR('M-22 -10.200Q0 -4.700 22 -10.200', l, 1.4, .8) + decote(pele, e), braco: manga(c, s, pele, 5.5, false) }),
  };
  const roupas = {
    /** A roupa da pessoa, a da Igoteca. */
    casa: (av) => {
      const a = completa(av), c = corDe('corRoupa', a.corRoupa), pele = corDe('pele', a.pele), r = ROUPAS[a.roupa]({ c, s: esc(c, .18), l: cla(c, .32), e: esc(c, .34), pele });
      const cc = r.calca || corDe('corCalca', a.corCalca), ce = esc(cc, .28), nua = r.saia || (a.calca === 'saia' && !r.calca);
      const tat = a.tatuagem === 'nenhuma' ? '' : NO_BRACO[a.tatuagem](tinta(a)); // num braço só, menos as que dão a volta
      const cs = corDe('corSapato', a.corSapato), branco = a.corSapato === 'branco', pe = SAPATOS[a.sapato]({ c: cs, e: branco ? '#B9AEDD' : esc(cs, .38), l: cla(cs, .35), f: branco ? '#D9D0EE' : '#FFF8EA', pele });
      return { tronco: (a.calca === 'saia' && !r.saia && !r.calca ? SAIA(cc, ce) : '') + `<g transform="translate(0 -4.700) scale(1 .91)">${r.tronco}</g>`, braco: r.braco.replace('<!--tatuagem-->', tat), bracoE: r.braco.replace('<!--tatuagem-->', ['faixas', 'fechado'].includes(a.tatuagem) ? tat : ''), perna: CALCAS[nua ? 'saia' : r.calca ? 'calca' : a.calca](cc, ce, pele, pe) };
    },
  };
  const veste = (av, roupa) => (typeof roupa === 'function' ? roupa : roupas[roupa] || roupas.casa)(completa(av));
  /**
   * O avatar inteiro em pé, sem a moldura do SVG: pés em (0, 0). Os braços passam na frente do tronco e atrás da cabeça;
   * o que sobe acima do ombro (acenar, votar) passa na frente dela.
   */
  function corpo(av, { roupa = 'casa', bracoE = 12, bracoD = -12, ...o } = {}) {
    const r = veste(av, roupa), [bx, by] = LUGAR.braco, [px, py] = LUGAR.perna, [, cy] = LUGAR.cabeca;
    const lado = (s, g) => `<g transform="translate(${s * bx} ${by}) rotate(${g})${s < 0 ? ' scale(-1 1)' : ''}">${(s < 0 && r.bracoE) || r.braco}</g>`, alto = (g) => Math.abs(g) > 75;
    const bracos = [[-1, bracoE], [1, bracoD]], poe = (sobe) => bracos.filter(([, g]) => alto(g) === sobe).map(([s, g]) => lado(s, g)).join('');
    return `<g><g transform="translate(${-px} ${py}) scale(-1 1)">${r.perna}</g><g transform="translate(${px} ${py})">${r.perna}</g>${r.tronco}${poe(false)}<g transform="translate(0 ${cy}) scale(${K})">${cabeca(av, o)}</g>${poe(true)}</g>`;
  }
  /** corte: 'corpo' (inteiro), 'rosto' (quadrado, para bolinhas pequenas) ou um pedaço ("x y largura altura", como em `partes`). */
  function desenha(av, { roupa = 'casa', corte = 'corpo', ...o } = {}) {
    if (corte === 'rosto') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-31 -109 64 64">${corpo(av, { roupa, ...o })}</svg>`;
    if (corte !== 'corpo') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${corte}">${corpo(av, { roupa, ...o })}</svg>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-42 -124 84 130"><ellipse cx="1" cy="1" rx="24" ry="4" fill="#150F33" opacity=".22"/>${corpo(av, { roupa, ...o })}</svg>`;
  }
  /** Um avatar sorteado: `sorte` é uma função de 0 a 1. As partes com `raro` saem vazias nessa proporção das vezes. */
  function sorteia(sorte) { return Object.fromEntries(partes.map((q) => { const vazia = q.raro ? q.opcoes[0] : null, cheias = q.opcoes.filter((o) => o !== vazia); const r = sorte(), s = sorte(); const comuns = cheias.filter((o) => !(q.pouco || []).includes(o.id)), l = q.pouco && r > .08 ? comuns : cheias; return [q.id, vazia && r < q.raro ? vazia.id : l[Math.floor(s * l.length)].id]; })); }

  /** Doze combinações prontas, para começar de alguma ou preencher uma demonstração. */
  const prontos = [
    { pele: 'p6', cabelo: 'cacheado', cor: 'vermelho' }, { pele: 'p2', cabelo: 'coque', olhos: 'puxados', cor: 'azul' }, { pele: 'p3', cabelo: 'curto', corCabelo: 'ruivo', barba: 'cheia', cor: 'amarelo' },
    { pele: 'p3', cabelo: 'franja', oculos: 'redondo', cor: 'turquesa' }, { pele: 'p5', cabelo: 'moicano', corCabelo: 'roxo', brincos: 'argola', cor: 'rosa' }, { pele: 'p2', cabelo: 'coque', corCabelo: 'branco', oculos: 'redondo', corOculos: 'vermelho', marcas: 'rugas', corOlhos: 'azul', cor: 'branco' },
    { pele: 'p8', cabelo: 'trancas', cor: 'verde' }, { pele: 'p3', cabelo: 'topete', corCabelo: 'loiro', corOlhos: 'verde', cor: 'laranja' }, { pele: 'p5', topo: 'lenco', corTopo: 'roxo', olhos: 'cilios', cor: 'roxo' },
    { pele: 'p2', cabelo: 'calvo', barba: 'bigode', nariz: 'redondo', cor: 'marinho' }, { pele: 'p1', cabelo: 'rabo', corCabelo: 'ruivo', marcas: 'sardas', corOlhos: 'verde', cor: 'azul-claro' }, { pele: 'p9', cabelo: 'dreads', topo: 'gorro', corTopo: 'laranja', boca: 'sorrisao', cor: 'vinho' },
  ].map(completa);
  const api = { partes, prontos, desenha, corpo, cabeca, completa, sorteia, roupas, subida, K, LUGAR, sapato, ROSTO, corDe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AvatarPecas = api;
})(typeof window !== 'undefined' ? window : globalThis);
