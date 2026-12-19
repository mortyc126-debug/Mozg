'use strict';
const assert=require('node:assert/strict');
const {mutate,safe}=require('./evolve');
const {validate,run}=require('./brain');
const {stream}=require('../neuron5/src/rng');
const rand=stream(42,'test');
let g=[];
for(let i=0;i<1000;i++) {
  const old=JSON.stringify(g), child=mutate(g,rand);
  assert.equal(JSON.stringify(g),old);
  validate(child);
  g=child;
}
assert.throws(()=>validate([{src:7,gate:0,w:1,lag:0}]));
assert.throws(()=>validate(Array(9).fill({src:0,gate:0,w:1,lag:0})));
const base={value:1,winter:1,share:.7};
assert(!safe({...base,value:1.009},base));
assert(!safe({...base,value:2,share:.5},base));
assert(!safe({...base,value:2,winter:1.1},base));
assert(safe({...base,value:1.02},base));
assert.deepEqual(run(110,g,true),run(110,g,true));
console.log('OK');
const {life,replay}=require('./live');
assert(replay(Array(16).fill([1,1.2])));
assert(!replay([...Array(8).fill([1,2]),...Array(8).fill([1,.9])]));
const seedGenes=JSON.stringify(g);
assert.equal(life(321,g,true).log.length,2);
assert.equal(JSON.stringify(g),seedGenes);
console.log('Live OK');
