'use strict';
const fs = require('node:fs');
const { med, wil2 } = require('../neuron5/tools/stats');
const read = file => fs.readFileSync(__dirname+'/'+file,'utf8').trim().split(/\n/).map(JSON.parse);
const runs = read('results.jsonl');
const groups = {};
for(const mode of ['memory','random','immediate']) groups[mode] = runs.filter(r=>r.mode===mode);
for(const k of ['A','B','R']) groups[k] = read('../neuron5/results/s11/s11_'+k+'.jsonl');
const metrics = {share:r=>r.seas.deliverShare ?? 0, comfort:r=>r.comfort, winter:r=>r.seas.winterDeaths};
for(const [name,rows] of Object.entries(groups)) {
  rows.sort((a,b)=>a.seed-b.seed);
  if(rows.length!==24 || rows.some((r,i)=>r.seed!==i+1)) throw Error(name);
  console.log(name,...Object.values(metrics).map(f=>med(rows.map(f)).toFixed(4)));
}
for(const [name,rows] of Object.entries(groups)) {
  if(name==='memory') continue;
  for(const [key,f] of Object.entries(metrics)) {
    const d = groups.memory.map((r,i)=>f(r)-f(rows[i]));
    if(!d.every(Number.isFinite)) throw Error(key);
    console.log('memory vs',name,key, med(d).toFixed(4),wil2(d).p.toPrecision(3),
      d.filter(x=>key==='winter'?x<0:x>0).length);
  }
}
