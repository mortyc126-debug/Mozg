'use strict';
const {Brain7}=require('../neuron7/brain');
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
function simulate(seed,genome) {
  const period=seed>=601?[3200,4000,4800][(seed-601)%3]:4000;
  const cfg=make({BG:1,SPEAK:1,SPX:1,MAP:0,HLAG:10,INV:1,SPT:1,NAV:1,SEAS:1,SPER:period});
  const w=new World(cfg,seed);
  const brain=genome?new (require('./brain').Brain8)(cfg,w,seed,genome):new Brain7(cfg,w,seed,[]);
  const I=w.innate;
  let sum=0, signal='';
  for(let i=1;i<=cfg.ROUNDS;i++) {
    brain.step();
    sum+=(brain.obs[I.fl]+brain.obs[I.fr])/2;
    if(i%100===0) {
      signal+=Number(sum/100>.04);
      sum=0;
    }
  }
  const {comfort,seas}=w.result();
  return {seed,period,comfort,winter:seas.winterDeaths,share:seas.deliverShare??0,signal,
    actions:brain.actions};
}
if(require.main===module) {
  const [id,path]=process.argv.slice(2);
  if(!Number.isSafeInteger(+id)) throw Error('Нужен сид');
  console.log(JSON.stringify(simulate(+id,path?{...JSON.parse(require('fs').readFileSync(path)).genome,hold:process.argv[4]==='hold',adaptive:process.argv[4]==='adaptive'}:null)));
}
module.exports={simulate};
