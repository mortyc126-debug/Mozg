'use strict';
const fs=require('node:fs');
const {replay}=require('./memory');
const {stream}=require('../neuron5/src/rng');
function score(rows,g) {
  const values=rows.map(r=>replay(r.signal,g));
  const avg=key=>values.reduce((s,v)=>s+v[key],0)/values.length;
  return {loss:avg('error'),hold:avg('hold')};
}
function evolve(rows,parent=null,rounds=5) {
  const train=rows.filter(r=>r.seed>=401&&r.seed<=406);
  const check=rows.filter(r=>r.seed>=501&&r.seed<=508);
  if(new Set(train.map(r=>r.seed)).size!==6||new Set(check.map(r=>r.seed)).size!==8)
    throw Error('Нужны все миры отбора');
  let genome=parent?.genome??null;
  const history=parent?.history.slice()??[];
  const axes={depth:[16,24,32,48,64,80,96],k:[1,2,3,5],decay:[.8,.9,.95,.97,.99]};
  const loss=group=>genome?score(group,genome).loss:score(group,{depth:16,k:1,decay:.9}).hold;
  let a=loss(train),b=loss(check);
  for(let step=0;step<rounds;step++) {
    const generation=history.length+1, r=stream(generation,'поиск памяти');
    const pick=arr=>arr[Math.floor(r()*arr.length)];
    const children=Array.from({length:8},()=>{
      const g={...genome};
      const change=pick(Object.keys(axes));
      for(const [key,options] of Object.entries(axes))
        if(!genome||key===change) g[key]=pick(options.filter(x=>x!==g[key]));
      return {g,train:score(train,g).loss};
    });
    const best=children.sort((x,y)=>x.train-y.train)[0];
    const validation=score(check,best.g).loss;
    const accepted=best.train<.99*a&&validation<.99*b;
    history.push({generation,previous:[a,b],best,validation,accepted});
    if(accepted) {genome=best.g;a=best.train;b=validation;}
  }
  return {genome,history};
}
if(require.main===module) {
  const [file='selection.jsonl',parent]=process.argv.slice(2);
  const state=evolve(fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse),
    parent?JSON.parse(fs.readFileSync(parent,'utf8')):null);
  if(!state.genome) throw Error('Остался контроль');
  console.log(JSON.stringify(state,null,2));
}
module.exports={evolve};
