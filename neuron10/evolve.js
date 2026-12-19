'use strict';
const fs=require('node:fs');
const exec=require('node:util').promisify(require('node:child_process').execFile);
const {axes,validate}=require('./brain');
const {stream}=require('../neuron5/src/rng');
const training=[801,802,803],check=[807,808,809,810,811,812];
function mean(rows,key='comfort') {
  if(!rows.length||rows.some(r=>!Number.isFinite(r[key]))) throw Error(key);
  return rows.reduce((s,r)=>s+r[key],0)/rows.length;
}
function accept(parent,child) {
  return ['train','check'].every(k=>mean(child[k])>=mean(parent[k])*1.01)
    && mean(child.check,'share')>=mean(parent.check,'share')-.05
    && mean(child.check,'winter')<=mean(parent.check,'winter')+.05;
}
function offspring(parent,generation) {
  const rand=stream(generation,'наследование маршрутов');
  const pick=a=>a[Math.floor(rand()*a.length)];
  const children=[];
  while(children.length<4) {
    const g={...parent};
    const keys=Object.keys(axes);
    for(let n=0;n<(parent?2:6);n++) {
      const key=keys.splice(Math.floor(rand()*keys.length),1)[0];
      g[key]=pick(axes[key].filter(x=>x!==g[key]));
    }
    validate(g);
    if(!children.some(c=>Object.keys(axes).every(k=>g[k]===c[k]))) children.push(g);
  }
  return children;
}
async function batch(jobs) {
  const rows=[];
  let next=0;
  async function worker() {
    while(next<jobs.length) {
      const i=next++, [seed,g]=jobs[i];
      const {stdout}=await exec(process.execPath,[__dirname+'/run.js',String(seed),JSON.stringify(g)]);
      rows[i]=JSON.parse(stdout);
    }
  }
  await Promise.all(Array.from({length:6},worker));
  return rows;
}
async function evolve(file,rounds) {
  if(!Number.isSafeInteger(rounds)||rounds<1) throw Error('Число поколений');
  const archive=fs.readFileSync(__dirname+'/../neuron9/two.jsonl','utf8').trim().split('\n').map(JSON.parse);
  const old=ids=>ids.map(id=>archive.find(r=>r.seed===id));
  const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):
    {parent:{g:null,train:old(training),check:old(check)},history:[]};
  for(let n=0;n<rounds;n++) {
    const generation=state.history.length+1;
    const genes=offspring(state.parent.g,generation);
    const rows=await batch(genes.flatMap(g=>training.map(id=>[id,g])));
    const variants=genes.map((g,i)=>({g,train:rows.slice(i*3,i*3+3)}));
    variants.sort((a,b)=>mean(b.train)-mean(a.train));
    const leader=variants[0];
    leader.check=await batch(check.map(id=>[id,leader.g]));
    const accepted=accept(state.parent,leader);
    state.history.push({generation,variants,accepted});
    if(accepted) state.parent=leader;
    const best=state.history.map(h=>h.variants[0]).sort((a,b)=>mean(b.check)-mean(a.check))[0];
    state.candidate=state.parent.g??best.g;
    fs.writeFileSync(file+'.tmp',JSON.stringify(state)+'\n');
    fs.renameSync(file+'.tmp',file);
    console.log(generation,accepted,mean(leader.train),mean(leader.check),state.candidate);
  }
}
if(require.main===module) evolve(process.argv[2]||'colony.json',Number(process.argv[3]||2))
  .catch(e=>{console.error(e);process.exitCode=1;});
module.exports={mean,accept,offspring};
