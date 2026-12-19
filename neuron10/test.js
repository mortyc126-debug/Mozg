'use strict';
const assert=require('node:assert/strict');
const {Planner,Brain10,validate}=require('./brain');
const {accept,offspring}=require('./evolve');
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
const g={stops:2,memory:96,decay:.95,horizon:140,risk:2,gain:1};
const cfg=make({BG:1,SEAS:1,NAV:1});
assert.throws(()=>validate({...g,stops:3}));
const original=JSON.stringify(g);
for(let generation=1;generation<=20;generation++) {
  const genes=offspring(g,generation);
  assert.deepEqual(genes,offspring(g,generation));
  for(const child of genes) {
    validate(child);
    assert.equal(Object.keys(g).filter(k=>g[k]!==child[k]).length,2);
  }
}
assert.equal(JSON.stringify(g),original);
const sample=(comfort,share=.7,winter=.5)=>({
  train:[{comfort}],check:[{comfort,share,winter}]
});
assert(!accept(sample(1),sample(1.009)));
assert(accept(sample(1),sample(1.02)));
assert(!accept(sample(1),sample(1.3,.6)));
assert(!accept(sample(1),sample(1.3,.7,.6)));
for(const period of [64,80,96]) {
  const x=new Planner(cfg,g);
  for(let t=0;t<40000;t++) x.senseSignal(t%(period*50)<period*25?1:0);
  assert.equal(x.stats.forecasts,400);
  assert.equal(x.expert.memory.lag,period);
  assert(x.stats.loss<x.stats.holdLoss);
  assert.equal(x.queue.length,5);
}
const p=new Planner(cfg,g);
p.level=[.42,.35];p.smell=[1,1,0];p.yield=[[1,0],[0,1],[0,0]];
p.p=1;
const first=p.choose(1);
p.p=0;
assert.notEqual(first,p.choose(1));
p.neutral=true;
const score=p.imagine([1]);
p.p=1;
assert.equal(p.imagine([1]),score);
const b=new Brain10(cfg,new World(cfg,777),777,g);
for(let i=0;i<500;i++) {
  b.step();
  if(b.obs[b.body.cr]>.5) assert.equal(b.planner.ttl,0);
  assert(b.u.every(Number.isFinite));
}
console.log('OK');
const {audit}=require('./report');
const history=require('./history.json');
audit(history);
assert.deepEqual(history.candidate,require('./genome.json'));
console.log('История проверена');
