'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {med,wil2}=require('../neuron5/tools/stats');
const {periods}=require('./run');
const {modes,replay,stress}=require('./replay');
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
const fmt=x=>Number(x.toPrecision(6));
function load(mode) {
  const rows=fs.readFileSync(__dirname+'/'+mode+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows.length,24);
  rows.forEach((r,i)=>{
    assert.equal(r.seed,1001+i);
    assert.equal(r.mode,mode);
    assert.equal(r.period,50*periods[i]);
    assert.match(r.signal,/^[01]{800}$/);
    for(const key of ['comfort','share','winter','deaths','loss']) assert(Number.isFinite(r[key]));
    const out=replay(r.signal,mode);
    assert(Math.abs(out.loss-r.loss)<1e-12);
    if(mode==='adaptive') {
      const {loss,...resources}=out;
      assert.deepEqual(resources,r.resources);
    }
  });
  return rows;
}
function paired(a,b,higher=true) {
  const d=a.map((v,i)=>v-b[i]);
  return {delta:med(d),wins:d.filter(x=>higher?x>0:x<0).length,p:wil2(d).p};
}
function resources(rows) {
  const count=fn=>rows.filter(fn).length;
  return {opened:count(r=>r.events.length),accepted:count(r=>r.accepted),released:count(r=>r.released),
    retained:count(r=>r.phase==='active'),depth:mean(rows.map(r=>r.depth)),
    detectors:mean(rows.map(r=>r.detectors)),probeRent:mean(rows.map(r=>r.probeRent))};
}
function forecast(rows) {
  const data=modes.map(mode=>rows.map(r=>replay(r.signal,mode)));
  const [short,long,adaptive]=data.map(a=>a.map(x=>x.loss));
  const usage=resources(data[2]);
  const diff=paired(adaptive,short,false);
  console.log('Общие входы, средняя ошибка short, long, adaptive',...[short,long,adaptive].map(x=>fmt(mean(x))));
  console.log('Против short',diff,'Ресурсы',usage);
  console.log('Сигналы',new Set(rows.map(r=>r.signal)).size,'из',rows.length);
  const pass=diff.delta<0&&diff.p<.01&&mean(adaptive)<=mean(long)+.02&&usage.depth<120;
  console.log('Прогноз',pass);
  return pass;
}
function behavior(groups) {
  const keys=['comfort','share','winter','deaths','loss'];
  const col=(m,k)=>groups[m].map(r=>r[k]);
  let pass=true;
  for(const name of modes) console.log(name,...keys.map(k=>fmt(med(col(name,k)))));
  for(const name of ['short','long']) for(const k of keys) {
    const base=col(name,k);
    const {delta,wins,p}=paired(col('adaptive',k),base,['comfort','share'].includes(k));
    console.log('adaptive vs',name,k,fmt(delta),wins,fmt(p));
    if(k==='comfort'&&!(delta>=.01*med(base)&&p<.01)) pass=false;
    if(k==='share'&&delta<-.0500000001) pass=false;
    if(k==='winter'&&delta>.0500000001) pass=false;
  }
  console.log('Ресурсы в симуляторе',resources(groups.adaptive.map(r=>r.resources)));
  console.log('Поведение',pass);
  return pass;
}
function disturbances() {
  for(const kind of ['flat','noise','slow-fast','fast-slow','slow-noise']) {
    const a=Array.from({length:24},(_,i)=>replay(stress(kind,1101+i),'adaptive'));
    console.log(kind,resources(a));
  }
}
function changes() {
  const rows=fs.readFileSync(__dirname+'/switch.jsonl','utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows.length,8);
  for(const [i,r] of rows.entries()) {
    assert.equal(r.seed,1201+i);
    assert.deepEqual([r.first,r.second],i%2?[2500,5000]:[5000,2500]);
    const decision=r.resources.events.find(e=>e.t>400&&['release','accept'].includes(e.event));
    console.log(r.seed,r.first,r.second,r.before,r.after,decision?.event,
      decision?(decision.t-400)*50:null);
  }
}
if(require.main===module) {
  const short=load('short');
  const ok=forecast(short);
  disturbances();
  if(process.argv[2]!=='forecast') {
    const body=behavior({short,long:load('long'),adaptive:load('adaptive')});
    changes();
    console.log(ok&&body?'Оба критерия пройдены':'Оставить экспериментальным');
  }
}
