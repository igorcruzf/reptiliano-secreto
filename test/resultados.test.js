// Como a partida acabou, para o perfil de cada pessoa (a opção `results` do base.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../game.js');

const end = (won) => ({ phase: 'end', won, roles: { a: 'crew', b: 'reptile', c: 'chief' } });

test('vence o lado inteiro, também quem foi pro espaço', () => {
  assert.deepEqual(G.results(end('crew')), { by: { a: 'won', b: 'lost', c: 'lost' } });
  assert.deepEqual(G.results(end('reptiles')), { by: { a: 'lost', b: 'won', c: 'won' } });
  assert.deepEqual(G.results(end(null)), null);
});
