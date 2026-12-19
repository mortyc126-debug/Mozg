'use strict';
// Экспериментальный режим. Память и тело не сбрасываются между пробами.
const fs=require('node:fs');
const {Brain7}=require('./brain');
const {mutate}=require('./evolve');
const {stream}=require('../neuron5/src/rng');
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');

function replay(pairs) {
  // Два независимых по составу отрезка должны подтвердить знак эффекта.
  return [pairs.slice(0,8),pairs.slice(8)].every(part=>{
    if(part.length!==8) return false;
    const gain=part.reduce((s,p)=>s+p[1]-p[0],0);
    return gain>.01*part.reduce((s,p)=>s+Math.abs(p[0]),0) &&
      part.filter(p=>p[1]>p[0]).length>=5;
  });
}
function life(seed,initial,fast=false) {
  const cfg=make({BG:1,SEAS:1,NAV:1,...(fast?{ROUNDS:6400}:
    {SPEAK:1,SPX:1,MAP:0,HLAG:10,INV:1,SPT:1})});
  const w=new World(cfg,seed), brain=new Brain7(cfg,w,seed,initial);
  const r=stream(seed,'живые пробы'), log=[];
  const ports=[...brain.stem.props,...brain.nav.props,brain.course];
  let genes=initial;
  while(brain.t+3200<=cfg.ROUNDS) {
    const child=mutate(genes,r);
    const variants=[brain.cells, child.map(g=>({...g,state:0,port:ports[g.src]}))];
    const pairs=[];
    for(let i=0;i<16;i++) {
      const row=[];
      for(const arm of r()<.5?[0,1]:[1,0]) {
        brain.cells=variants[arm];
        let sum=0;
        for(let j=0;j<100;j++) {
          brain.step();
          if(j>=20) sum+=w.comfort();
        }
        row[arm]=sum/80-.002*brain.cells.length;
      }
      pairs.push(row);
    }
    const accepted=replay(pairs);
    log.push({time:brain.t,child,accepted,pairs});
    if(accepted) genes=child;
    brain.cells=variants[Number(accepted)];
  }
  while(brain.t<cfg.ROUNDS) brain.step();
  return {seed,genes,log,comfort:w.result().comfort};
}
if(require.main===module) {
  const [file,seed]=process.argv.slice(2);
  if(!Number.isSafeInteger(+seed)) throw Error('node live.js founder.json 301');
  console.log(JSON.stringify(life(+seed,JSON.parse(fs.readFileSync(file,'utf8')).genes)));
}
module.exports={life,replay};
