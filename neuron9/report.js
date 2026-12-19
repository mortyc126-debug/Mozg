'use strict';
const fs=require('node:fs');
const {med,wil2}=require('../neuron5/tools/stats');
function load(mode) {
  const rows=fs.readFileSync(__dirname+'/'+mode+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
  rows.sort((a,b)=>a.seed-b.seed);
  if(rows.length!==24||rows.some((r,i)=>r.seed!==801+i||r.period!==[3200,4000,4800][i%3]||
      r.mode!==mode||!['comfort','share','winter','deaths'].every(key=>Number.isFinite(r[key]))))
    throw Error('Неполный набор '+mode);
  return rows;
}
const groups=['base','one','two'].map(load);
const metrics=['comfort','share','winter','deaths'];
for(const rows of groups) {
  console.log(rows[0].mode,...metrics.map(k=>med(rows.map(r=>r[k])).toFixed(5)));
}
const two=groups[2];
let pass=true;
for(const rows of groups.slice(0,2)) {
  for(const key of metrics) {
    const d=two.map((r,i)=>r[key]-rows[i][key]);
    const higher=key==='comfort'||key==='share';
    const {p}=wil2(d);
    console.log('two vs',rows[0].mode,key,med(d).toFixed(5),
      d.filter(x=>higher?x>0:x<0).length,p.toPrecision(4));
    if(key==='comfort'&&!(med(d)>0&&p<.01)) pass=false;
    if(rows===groups[0]&&((key==='share'&&med(d)<-.05-1e-10)||(key==='winter'&&med(d)>.05+1e-10))) pass=false;
  }
}
const total=k=>two.reduce((s,r)=>s+r.stats[k],0);
console.log('changed',total('changed'),'of',total('plans'),'branches',total('branches'));
console.log(pass?'Критерии пройдены':'Сохранить стабильную версию');
