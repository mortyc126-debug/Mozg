'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {mean,accept,offspring}=require('./evolve');
const {med,wil2}=require('../neuron5/tools/stats');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8').trim().split('\n').map(JSON.parse);
function verify(rows,ids) {
  assert.deepEqual(rows.map(x=>x.seed),ids);
  for(const r of rows) {
    assert.equal(r.period,[3200,4000,4800][(r.seed-801)%3]);
    for(const k of ['comfort','share','winter','deaths']) assert(Number.isFinite(r[k]));
  }
  return rows;
}
function audit(state) {
  const base=read('../neuron9/two.jsonl');
  const get=ids=>ids.map(id=>base.find(x=>x.seed===id));
  const train=[801,802,803],check=[807,808,809,810,811,812];
  let parent={g:null,train:get(train),check:get(check)};
  console.log('Родитель',mean(parent.train),mean(parent.check));
  for(const [i,h] of state.history.entries()) {
    assert.equal(h.generation,i+1);
    const children=offspring(parent.g,h.generation);
    const leader=h.variants[0];
    assert.equal(h.variants.length,children.length);
    for(const child of h.variants) {
      verify(child.train,train);
      assert(children.some(g=>Object.keys(g).every(k=>g[k]===child.g[k])));
      assert(mean(child.train)<=mean(leader.train));
    }
    verify(leader.check,check);
    assert.equal(accept(parent,leader),h.accepted);
    console.log(h.generation,mean(leader.train),mean(leader.check),h.accepted);
    if(h.accepted) parent=leader;
  }
  assert.deepEqual(parent,state.parent);
  const best=state.history.map(h=>h.variants[0]).sort((a,b)=>mean(b.check)-mean(a.check))[0];
  assert.deepEqual(state.candidate,parent.g??best.g);
  return parent.g!==null;
}
function report() {
  const state=require('./history.json');
  let pass=audit(state);
  assert.deepEqual(state.candidate,require('./genome.json'));
  const ids=Array.from({length:24},(_,i)=>901+i);
  const groups={};
  const keys=['comfort','share','winter','deaths'];
  for(const name of ['one','two','neutral','new']) {
    const rows=groups[name]=verify(read(name+'.jsonl'),ids);
    if(name==='one'||name==='two') assert(rows.every(x=>x.mode===name));
    console.log(name,...keys.map(k=>med(rows.map(r=>r[k])).toFixed(5)));
  }
  for(const name of ['one','two','neutral']) for(const k of keys) {
    const base=groups[name].map(r=>r[k]);
    const d=groups.new.map((r,i)=>r[k]-base[i]);
    const p=wil2(d).p,delta=med(d),sign=['share','comfort'].includes(k)?1:-1;
    console.log('new vs',name,k,delta.toFixed(5),d.filter(x=>x*sign>0).length,p.toPrecision(4));
    if(name==='neutral') continue;
    if(k==='comfort'&&!(delta>=.01*med(base)&&p<.01)) pass=false;
    if(k==='share'&&delta<-.0500000001) pass=false;
    if(k==='winter'&&delta>.0500000001) pass=false;
  }
  for(const k of ['loss','holdLoss']) console.log(k,med(groups.new.map(r=>r.stats[k]/r.stats.forecasts)));
  for(const period of [3200,4000,4800]) {
    const rows=groups.new.filter(r=>r.period===period);
    assert(rows.every(r=>r.stats.forecasts===400));
    console.log(period,...['loss','holdLoss'].map(k=>med(rows.map(r=>r.stats[k]/r.stats.forecasts))));
  }
  console.log(pass?'Критерии пройдены':'Сохранить прежнюю версию');
}
if(require.main===module) report();
module.exports={audit};
