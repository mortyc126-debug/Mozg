'use strict';
const fs=require('node:fs');
const {promisify}=require('node:util');
const exec=promisify(require('node:child_process').execFile);
const {stream}=require('../neuron5/src/rng');
const {run,validate}=require('./brain');

function mutate(parent,r) {
  const pick=a=>a[Math.floor(r()*a.length)];
  const genes=parent.map(g=>({...g}));
  const op=r();
  if (!genes.length || (op<.45 && genes.length<8)) {
    genes.push({src:Math.floor(7*r()),gate:pick([0,0,0,1,2,3,4]),
      w:pick([-1.5,-.75,.75,1.5,2]),lag:pick([0,.4,.7])});
  } else if (op>.9) genes.splice(Math.floor(r()*genes.length),1);
  else {
    const g=pick(genes);
    const key=pick(['src','gate','lag','w','w']);
    g[key]=pick({src:[0,1,2,3,4,5,6],gate:[0,1,2,3,4],lag:[0,.4,.7],
      w:[-3,-2,-1,-.5,.5,1,2,3]}[key].filter(v=>v!==g[key]));
  }
  validate(genes);
  return genes;
}
function score(genes,start,n) {
  const rows=Array.from({length:n},(_,i)=>run(start+i,genes,true));
  const avg=k=>rows.reduce((s,r)=>s+r[k],0)/n;
  return {value:avg('comfort')-.002*genes.length,share:avg('share'),winter:avg('winter')};
}
function better(a,b) {return a.value-b.value>=.01*Math.max(.01,Math.abs(b.value));}
function safe(a,b) {return better(a,b)&&a.share>=b.share-.05&&a.winter<=b.winter+.05;}
async function evolve(file,count) {
  if(!Number.isSafeInteger(count)||count<1) throw Error('Число поколений');
  const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):
    {genes:[],history:[]};
  validate(state.genes);
  let train=score(state.genes,101,6), check=score(state.genes,201,8);
  for(let i=0;i<count;i++) {
    const generation=state.history.length+1;
    const r=stream(generation,'мутации-7');
    const candidates=Array.from({length:8},()=>mutate(state.genes,r));
    const trials=await Promise.all(candidates.map(async genes=>{
      const {stdout}=await exec(process.execPath,[__filename,'--trial',JSON.stringify(genes)]);
      return {genes,train:JSON.parse(stdout)};
    }));
    trials.sort((a,b)=>b.train.value-a.train.value);
    const best=trials[0];
    const valid=better(best.train,train)?score(best.genes,201,8):null;
    const accepted=!!valid && safe(valid,check);
    state.history.push({generation,train,check,best,valid,accepted});
    if(accepted) {state.genes=best.genes;train=best.train;check=valid;}
    fs.writeFileSync(file+'.tmp',JSON.stringify(state,null,2)+'\n');
    fs.renameSync(file+'.tmp',file);
    console.log(generation,accepted,train.value,check.value,JSON.stringify(state.genes));
  }
}
if(require.main===module) {
  if(process.argv[2]==='--trial') console.log(JSON.stringify(score(JSON.parse(process.argv[3]),101,6)));
  else evolve(process.argv[2]||'colony.json',Number(process.argv[3]||1)).catch(e=>{console.error(e);process.exitCode=1;});
}
module.exports={mutate,safe};
