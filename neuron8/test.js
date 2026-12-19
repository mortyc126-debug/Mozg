'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {Memory,H,replay}=require('./memory');
const {Ensemble}=require('./ensemble');
const {evolve}=require('./evolve');
const state=require('./genome.json');
const {genome}=state;
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
const {Brain8}=require('./brain');
assert.throws(()=>new Memory({...genome,depth:2}));
for(const period of [26,32,40,48,54]) {
  const pattern='1'.repeat(period/2)+'0'.repeat(period/2);
  const signal=pattern.repeat(20).slice(0,400);
  const r=replay(signal,genome);
  assert(r.error<.001);
  assert.equal(r.lag,period);
}
const e=new Ensemble(genome);
for(let t=0;t<H;t++) e.observe(1);
assert.deepEqual(e.loss,[0,0,0]);
e.observe(0);
assert.deepEqual(e.loss,[.25,1,1]);
for(let t=0;t<400;t++) {
  const p=e.observe(t%2);
  assert(p>=0&&p<=1);
  assert(e.memory.history.length<=genome.depth);
  assert(e.pending.length<=H);
}
const rows=fs.readFileSync(__dirname+'/selection.jsonl','utf8').trim().split('\n').map(JSON.parse);
assert.deepEqual(evolve(rows),state);
assert.deepEqual(evolve(rows,evolve(rows,null,2),3),state);
for(const adaptive of [false,true]) {
  const cfg=make({BG:1,SEAS:1,NAV:1});
  const brain=new Brain8(cfg,new World(cfg,777),777,{...genome,adaptive});
  const model=adaptive?new Ensemble(genome):new Memory(genome);
  const I=brain.world.innate;
  let sum=0;
  for(let t=1;t<=1500;t++) {
    brain.step();
    sum+=(brain.obs[I.fl]+brain.obs[I.fr])/2;
    if(t%100===0) {
      assert.equal(brain.bus.val[brain.forecast],model.observe(Number(sum/100>.04)));
      sum=0;
    }
  }
}
console.log('OK');
