'use strict';
const {Brain7}=require('../neuron7/brain');
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
function run(seed,mode) {
  if(!['base','one','two'].includes(mode)||!Number.isSafeInteger(seed)) throw Error('node run.js <seed> base|one|two');
  const period=[3200,4000,4800][((seed-801)%3+3)%3];
  const cfg=make({BG:1,SPEAK:1,SPX:1,MAP:0,HLAG:10,INV:1,SPT:1,NAV:1,SEAS:1,SPER:period});
  const w=new World(cfg,seed);
  const brain=mode==='base'?new Brain7(cfg,w,seed,[]):new (require('./brain').Brain9)(cfg,w,seed,mode);
  for(let i=0;i<cfg.ROUNDS;i++) brain.step();
  const {comfort,seas,deaths}=w.result();
  return {seed,mode,period,comfort,winter:seas.winterDeaths,share:seas.deliverShare??0,deaths,stats:brain.planner?.stats};
}
if(require.main===module) console.log(JSON.stringify(run(+process.argv[2],process.argv[3])));
module.exports={run};
