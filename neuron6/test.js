'use strict';
const assert = require('node:assert/strict');
const { Episodes, Brain6 } = require('./brain');
const { make } = require('../neuron5/src/config');
const { World } = require('../neuron5/src/world');
const { Brain } = require('../neuron5/src/brain');

for (const target of [0,1,2]) {
  const smells = [0,0,0];
  smells[target] = 2.5;
  for (const delayed of [true,false]) {
    const m = new Episodes(() => (target+0.5)/3, true, delayed);
    for(let i=0;i<60;i++) assert.equal(m.step(true,[0,0,0],0.5,false),target);
    assert.equal(m.places[target].tries,1);
    m.step(false,smells,0.5,false);
    for(let i=0;i<4000;i++) m.step(false,[0,0,0],0.3,false);
    m.step(false,smells,1,true);
    assert.equal(m.places[target].paid,0);
    for(let i=0;i<2;i++) {
      m.step(false,smells,0.3,false);
      m.step(false,smells,0.8,false);
    }
    assert.equal(m.places[target].paid,Number(delayed));
    m.random = () => target === 2 ? 0.2 : 0.9;
    if (delayed) assert.equal(m.choose(),target);
  }
}
for(const SEAS of [0,1]) {
  const c = make({SEAS,BG:1,NAV:1});
  const a = new Brain(c,new World(c,7),7);
  const b = new Brain6(c,new World(c,7),7,SEAS?'off':'memory');
  for(let i=0;i<500;i++) {
    a.step(); b.step();
    assert.deepEqual(a.u,b.u);
  }
  assert.deepEqual(a.world.result(),b.world.result());
}
console.log('OK');
