'use strict';
const assert=require('node:assert/strict');
const {Adaptive,fixed,BASE,MAX,RENT}=require('./adaptive');
const {replay,stress}=require('./replay');
const {Brain11}=require('./brain');
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
const {H}=require('../neuron8/memory');
assert.throws(()=>new Adaptive().observe(2));
for(const d of [48,64,68,80,96,116,120]) {
  const x=new Adaptive(),base=fixed(BASE);
  const old=[],active=[],bits=[];
  for(let i=0;i<800;i++) {
    const bit=Number(i%d<d/2);
    bits.push(bit);
    const p=x.observe(bit),control=base.observe(bit);
    old.push(control);
    if(x.phase!=='active') assert.equal(p,control);
    else {
      assert.equal(x.cells[0].lag,d);
      active.push(i);
      assert.equal(Number(p>.5),Number((i+H)%d<d/2));
    }
    assert(x.extra.length<=MAX-BASE && x.cells.length<=MAX-BASE);
    assert(x.pending.length<=H && x.last.length<=H && x.recent.length<=64);
    assert(p>=0&&p<=1);
  }
  const s=x.summary();
  if(d<=64) assert.equal(active.length,0);
  else {
    const trial=s.events.find(e=>e.event==='trial');
    const accept=s.events.find(e=>e.event==='accept');
    assert.equal(active[0]+1,accept.t);
    assert.equal(accept.t-trial.t,H+99);
    assert.equal(x.extra.length,d-BASE);
    const labels=bits.slice(accept.t-100,accept.t);
    const err=labels.reduce((z,b,j)=>z+(b-old[trial.t-1+j])**2,0)/100;
    assert(Math.abs(err-accept.short)<1e-12);
    assert(accept.extended+accept.rent<.99*accept.short);
    assert.equal(x.cells.length,1);
  }
  assert(Math.abs(s.rent-(s.depth-BASE+s.detectors)*800*RENT)<1e-10);
}
for(const kind of ['noise','flat','slow-fast','slow-noise','fast-slow']) {
  const a=replay(stress(kind,1101),'adaptive');
  if(kind==='noise'||kind==='flat') assert.equal(a.accepted,0);
  if(kind.startsWith('slow-')) assert(a.released>0);
  if(kind==='fast-slow') assert.equal(a.phase,'active');
}
// Вся жизнь с постоянным входом не требует новых клеток.
assert.equal(replay('1'.repeat(800),'adaptive').depth,BASE);
const cfg=make({BG:1,SEAS:1,NAV:1});
const b=new Brain11(cfg,new World(cfg,777),777);
for(let i=0;i<1000;i++) b.step();
assert.equal(b.planner.expert.t,20);
assert(b.u.every(Number.isFinite));
console.log('OK');
