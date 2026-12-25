// Todos os nomes do jogo, num lugar só. Trocou aqui, trocou nas telas, nas cartas e no guia.
(function (root) {
  'use strict';
  const NOMES = {
    jogo: 'Reptiliano Secreto',
    tripulacao: 'Tripulação', tripulante: 'Tripulante', tripulantes: 'Tripulantes',
    reptiliano: 'Reptiliano', reptilianos: 'Reptilianos',
    lider: 'Basilisco',
    capitao: 'Capitão', engenheiro: 'Engenheiro',
    motor: 'Motor', motores: 'Motores',
    estufa: 'Estufa', estufas: 'Estufas',
    sim: 'Positivo', nao: 'Negativo',
    quente: 'Sangue quente', frio: 'Sangue frio',
    motim: 'Motim',
    votacao: 'Sala de votação', comando: 'Sala de comando',
    poder: { nada: 'Sem poder', exame: 'Exame de sangue', radar: 'Radar', troca: 'Troca de comando', espaco: 'Mandar pro espaço', botao: 'Espaço e botão', fim: 'Fim da viagem' },
    botao: 'Botão vermelho',
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = NOMES;
  else root.NOMES = NOMES;
})(typeof window !== 'undefined' ? window : globalThis);
