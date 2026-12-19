'use strict';
const fs=require('node:fs');
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
const {Brain10}=require('./brain');
function run(seed,g,neutral=false) {
  if(!Number.isSafeInteger(seed)) throw Error('Нужен сид');
  const period=[3200,4000,4800][((seed-801)%3+3)%3];
  const cfg=make({BG:1,SPEAK:1,SPX:1,MAP:0,HLAG:10,INV:1,SPT:1,NAV:1,SEAS:1,SPER:period});
  const w=new World(cfg,seed), brain=new Brain10(cfg,w,seed,g);
  brain.planner.neutral=neutral;
  for(let t=0;t<cfg.ROUNDS;t++) brain.step();
  const {comfort,seas,deaths}=w.result();
  return {seed,period,comfort,winter:seas.winterDeaths,share:seas.deliverShare??0,deaths,stats:brain.planner.stats};
}
if(require.main===module) {
  const [id,file]=process.argv.slice(2);
  const g=file.startsWith('{')?JSON.parse(file):JSON.parse(fs.readFileSync(file,'utf8'));
  console.log(JSON.stringify(run(+id,g,process.argv[4]==='neutral')));
}
module.exports={run};
