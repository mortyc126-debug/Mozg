'use strict';
const fs=require('node:fs');
const {run}=require('./brain');
const {med,wil2}=require('../neuron5/tools/stats');
const read=f=>fs.readFileSync(f,'utf8').trim().split(/\n/).map(JSON.parse);
function report(file) {
  const base=read(__dirname+'/../neuron6/results.jsonl').filter(x=>x.mode==='memory')
    .map(x=>({seed:x.seed,comfort:x.comfort,winter:x.seas.winterDeaths,share:x.seas.deliverShare??0}));
  const current=read(file);
  for(const rows of [base,current]) {
    rows.sort((a,b)=>a.seed-b.seed);
    if(rows.length!==24||rows.some((r,i)=>r.seed!==i+1)) throw Error('Нужны миры 1–24');
  }
  let pass=true;
  for(const key of ['comfort','share','winter']) {
    const d=current.map((r,i)=>r[key]-base[i][key]);
    if(!d.every(Number.isFinite)) throw Error(key);
    if(key==='comfort') pass=pass && med(d)>0 && wil2(d).p<.01;
    if(key==='share') pass=pass && med(d)>=-.05;
    if(key==='winter') pass=pass && med(d)<=.05;
    console.log(key,{before:med(base.map(r=>r[key])),after:med(current.map(r=>r[key])),
      delta:med(d),wins:d.filter(x=>key==='winter'?x<0:x>0).length,p:wil2(d).p});
  }
  console.log(pass?'Кандидат прошёл проверку':'Оставить исходную версию');
  return pass;
}
const [file,seed]=process.argv.slice(2);
if(!seed) report(file||__dirname+'/exam.jsonl');
else {
  if(!Number.isSafeInteger(+seed)) throw Error('Нужен целый сид');
  const {genes}=JSON.parse(fs.readFileSync(file,'utf8'));
  console.log(JSON.stringify(run(+seed,genes)));
}
