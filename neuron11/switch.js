'use strict';
// Дополнительная проверка в полном мире. Оба периода делят 20000.
// Граница смены совпадает с началом очередного лета.
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
const {Brain11}=require('./brain');
function switchRun(seed) {
  const first=seed%2?5000:2500,second=7500-first;
  const cfg=make({BG:1,SPEAK:1,SPX:1,MAP:0,HLAG:10,INV:1,SPT:1,NAV:1,SEAS:1,SPER:first});
  const w=new World(cfg,seed), brain=new Brain11(cfg,w,seed);
  for(let t=0;t<20000;t++) brain.step();
  const x=brain.planner.expert;
  const before=x.phase;
  cfg.SPER=second;
  for(let t=0;t<20000;t++) brain.step();
  return {seed,first,second,before,after:x.phase,resources:x.summary()};
}
if(require.main===module) console.log(JSON.stringify(switchRun(Number(process.argv[2]))));
module.exports={switchRun};
