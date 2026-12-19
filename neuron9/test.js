'use strict';
const assert=require('node:assert/strict');
const {Model}=require('./model');
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
const {Brain9}=require('./brain');
const cfg=make({BG:1,NAV:1,SEAS:1});
const m=new Model(cfg);
m.level=[.3,.4];
m.smell=[.15,1,0];
assert.equal(m.choose(2),-1);
m.yield=[[1,0],[0,1],[0,0]];
const before=JSON.stringify(m);
const scores=[[],[0],[1],[0,1],[1,0]].map(route=>m.imagine(route));
assert.equal(JSON.stringify(m),before);
assert.equal(m.choose(1),0);
assert.equal(m.choose(2),1);
assert.equal(m.stats.changed,1);
assert(scores.every(Number.isFinite));
console.log('Маршруты ∅, A, B, AB, BA',scores.map(x=>x.toFixed(3)));
m.level=[.12,.12];
assert(Math.abs(m.imagine([])-m.imagine([0]))<1e-8);
assert(Math.abs(m.imagine([])-m.imagine([1]))<1e-8);
assert(m.imagine([1,0])>m.imagine([0,1]));
m.level=[.01,.5];
assert.equal(m.choose(2),-1);
for(let source=0;source<3;source++) {
  const x=new Model(cfg);
  const smell=[0,0,0];
  smell[source]=2.6;
  x.observe([.4,.4],smell,false);
  for(let i=0;i<8;i++) x.observe([.9,.4],smell,false);
  assert(x.yield[source][0]>.25);
  assert.equal(x.yield[source][1],0);
  assert.equal(x.choose(2),source);
  const y=new Model(cfg);
  y.observe([.1,.1],smell,false);
  for(let i=0;i<12;i++) y.observe([1,1],smell,i===0);
  assert.equal(y.yield[source][0],0);
}
const w=new World(cfg,55),brain=new Brain9(cfg,w,55,'two');
for(let t=0;t<500;t++) {
  brain.step();
  assert(brain.u.every(Number.isFinite));
  if(brain.obs[w.innate.cr]>.5) assert.equal(brain.planner.ttl,0);
}
assert(brain.planner.stats.plans>0);
console.log('OK');
