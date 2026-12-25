# Reptiliano Secreto

Jogo de papéis secretos para 5 a 10 pessoas em volta da mesma mesa. Uma nave volta para casa, e parte da tripulação é réptil com
roupa de gente. A **Tripulação** quer ligar os motores e chegar. Os **Reptilianos** querem esquentar a nave até ela ser deles, e
protegem o chefe, o **Basilisco**.

1. Cada pessoa recebe um papel secreto no próprio celular, embaixo de um zíper: puxou, vê; soltou, fecha.
2. Quem está com o quepe é o **Capitão** e chama alguém para **Engenheiro**. A mesa discute, e todo mundo vota ao mesmo tempo. A
   dupla passa com mais da metade de Positivo.
3. O Capitão abre três ordens, joga uma fora e passa duas. O Engenheiro joga uma fora, e a outra liga: **Motor** ou **Estufa**. Até
   ligar, os dois ficam em silêncio. Depois podem contar o que viram, ou mentir.
4. Algumas Estufas dão um poder ao Capitão: Exame de sangue, Radar, Troca de comando ou Mandar pro espaço. Com cinco Estufas, vale o
   botão vermelho, que joga as duas ordens fora se os dois quiserem.
5. Três duplas seguidas sem ordem dão em **Motim**: a ordem de cima da pilha liga sozinha.

**A Tripulação vence** com cinco Motores, ou mandando o Basilisco pro espaço. **Os Reptilianos vencem** com seis Estufas, ou se o
Basilisco for eleito Engenheiro com três Estufas ou mais ligadas.

## O que fica na mesa e o que fica no celular

- **Tela na mesa** (padrão): a nave por dentro, num tablet, numa TV ou num celular que sobrar. A turma anda por ela, vota na sala de
  votação, decide na sala de comando, e cada poder tem a sua cena. Sem essa tela, a nave aparece no celular de cada um.
- **No celular** ficam os segredos: o papel, o voto antes de abrir, as ordens na mão, o resultado do exame e do radar.
- **O quepe é da mesa.** O jogo não sabe quem está sentado ao lado de quem, nem de quem é a vez: quem está com ele toca em "O quepe
  está comigo". Quem começa também é a mesa que escolhe.
- **A nave não entrega ninguém.** O jeito de andar, a sala em que a pessoa para e as cenas são iguais para os três papéis, e a tela da
  mesa não recebe papel, carta nem resultado. Só no fim os disfarces caem.
- **Ninguém trava a partida**: se quem ia decidir ficou sem sinal, quem organiza volta a rodada.

## Como funciona

Site 100% estático (GitHub Pages). A partida é um log de eventos que todos os aparelhos da sala guardam e trocam entre si pela
[biblioteca de salas da Igoteca](https://github.com/igorcruzf/academia_boardgame_backend) (`vendor/salas.js`). Os papéis estão no log de
todos, como em todo jogo da Igoteca: a tela só mostra a cada pessoa o que ela pode ver, mas quem abrir as ferramentas do navegador acha
o resto. É um jogo entre amigos.

| Arquivo | O que faz |
|---|---|
| `nomes.js` | Os nomes: lados, cargos, ordens, poderes. Para trocar um nome, é só aqui |
| `game.js` | As regras e o que cada tela pode ver |
| `desenho.js` | Os desenhos em SVG: a nave, as cartas, os bichos, a roupa da turma |
| `nave.js` | A nave viva, num canvas: a turma andando, a câmera e as cenas |
| `tela.js` | Liga a partida à nave: transforma cada novidade numa fila de cenas |
| `celular.js` | As peças do celular: o zíper, os votos, as ordens, a turma |
| `guia.js` | O "Como se joga" e a Ajuda, iguais para todo mundo |
| `app.js` | As telas |
| `vendor/pecas.js` | As peças do avatar, para quando o `/avatar.js` da Igoteca não abre |
| `vendor/salas.js` | Biblioteca de salas (cópia de `lib/dist/salas.js` do repositório do backend, 1.3 ou mais nova) |
| `/mesa.js`, `/avatar.js`, `/base.js` | Da [Igoteca](https://github.com/igorcruzf/igorcruzf.github.io), os mesmos em todos os jogos |

O avatar é o que a pessoa montou na Igoteca, vestido com a roupa da nave. Quem não montou recebe um sorteado.

## Rodar

```bash
npm start   # http://localhost:3000
npm test
```

## Crédito e licença

É uma adaptação do [Secret Hitler](https://www.secrethitler.com), de Mike Boxleiter, Tommy Maranges, Max Temkin e Mac Schubert, usado sob
a licença [Creative Commons BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br).

**O que mudou aqui:** o tema, todos os nomes, textos e desenhos, que são próprios; as cartas, os votos e o tabuleiro viraram celulares e
uma tela no meio da mesa; e há regras para quem fica sem sinal, sai ou chega no meio da partida. O número de cartas, os papéis por
tamanho de mesa, os poderes e as condições de vitória são os do original.

Este jogo tem a mesma licença, [CC BY-NC-SA 4.0](LICENSE): dá para copiar e mudar, com o crédito, sem ganhar dinheiro com ele e com a mesma
licença. Não é um produto oficial nem tem ligação com os autores do original. A biblioteca `vendor/salas.js` é da Igoteca.
