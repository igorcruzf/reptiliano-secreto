// Partidas inteiras ao acaso, em todos os tamanhos de mesa: sempre terminam, com as contas certas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { table, playOut, dice, R } = require('./mesa.js');

for (let n = 5; n <= 10; n++) {
  test(`${n} pessoas: sempre acaba, e a pilha nunca perde uma ordem`, () => {
    const how = {};
    for (let k = 0; k < 40; k++) {
      const t = table(n, `p${n}x${k}`);
      t.act('ana', 'start');
      let steps = 0;
      playOut(t, dice(n * 1000 + k), ({ st }) => {
        steps += 1;
        assert.equal(st.deck.length + st.discard.length + st.hand.length + st.motor + st.estufa, 17);
        assert.ok(st.phase === 'end' || st.deck.length >= 3 || ['orders', 'choice', 'button'].includes(st.phase));
        assert.ok(st.revolt >= 0 && st.revolt < R.REVOLT);
        assert.ok(st.phase === 'end' || (st.motor < 5 && st.estufa < 6));
      });
      const { st } = t;
      assert.equal(st.phase, 'end', `não acabou em ${steps} ações`);
      assert.equal(st.won, { motor: 'crew', ejected: 'crew', estufa: 'reptiles', elected: 'reptiles' }[st.why]);
      if (st.why === 'motor') assert.equal(st.motor, 5);
      if (st.why === 'estufa') assert.equal(st.estufa, 6);
      if (st.why === 'ejected') assert.equal(st.alive[t.chief], false);
      if (st.why === 'elected') assert.ok(st.estufa >= 3 && st.last.engineer === t.chief);
      how[st.why] = (how[st.why] || 0) + 1;
      // o que se conta no fim bate com o que foi ligado
      const h = st.history;
      assert.equal(h.filter((x) => x.order === 'motor').length, st.motor);
      assert.equal(h.filter((x) => x.order === 'estufa').length, st.estufa);
    }
    assert.ok(Object.keys(how).length >= 2, JSON.stringify(how));
  });
}
