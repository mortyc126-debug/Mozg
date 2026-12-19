'use strict';
const fs=require('node:fs');
const {med,wil2}=require('../neuron5/tools/stats');
const {stress,evaluate}=require('./stress');
const {replay}=require('./memory');
const {genome}=require('./genome.json');
function load(name) {
  const rows=fs.readFileSync(__dirname+'/'+name+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
  if(rows.length!==24||rows.some((r,i)=>r.seed!==601+i||!/^[01]{400}$/.test(r.signal)||
      r.period!==[3200,4000,4800][i%3])) throw Error(name);
  return rows;
}
function compare(label,rows,key,base,bkey,sign) {
  const a=rows.map(x=>x[key]),b=base.map(x=>x[bkey]);
  const d=a.map((x,i)=>x-b[i]);
  if(!d.every(Number.isFinite)) throw Error(label);
  console.log(label,key,...[med(a),med(b),med(d),wil2(d).p].map(x=>x.toPrecision(5)),
    d.filter(x=>x*sign>0).length);
}
const base=load('base');
for(const [label,signals] of [['recorded',base.map(r=>r.signal)],['stress',base.map(r=>stress(r.seed))]]) {
  const rows=signals.map(s=>replay(s,genome));
  console.log(label,'unique',new Set(signals).size);
  for(const key of ['hold','freq']) compare(label,rows,'error',rows,key,-1);
  if(label==='recorded') console.log('lags',rows.map(r=>r.lag));
}
const fresh=Array.from({length:24},(_,i)=>evaluate(stress(701+i),genome));
for(const key of ['error','freq','hold']) compare('fresh vs '+key,fresh,'ensemble',fresh,key,-1);
if(process.argv[2]!=='forecast') {
  const act=load('act'), hold=load('hold');
  for(const [label,other] of [['vs 7',base],['vs hold',hold]])
    for(const key of ['comfort','share','winter']) compare(label,act,key,other,key,key==='winter'?-1:1);
}
