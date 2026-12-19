'use strict';
const {make}=require('../neuron5/src/config');
const {World}=require('../neuron5/src/world');
const {Brain10}=require('../neuron10/brain');
const genome=require('../neuron10/genome.json');
const periods=[48,50,52,54,56,58,60,64,68,72,76,80,84,86,88,92,94,96,98,100,104,108,112,116];
function run(seed,mode) {
  if(!Number.isSafeInteger(seed)||!['short','long','adaptive'].includes(mode))
    throw Error('node run.js <сид> short|long|adaptive');
  const period=50*periods[((seed-1001)%24+24)%24];
  const cfg=make({BG:1,SPEAK:1,SPX:1,MAP:0,HLAG:10,INV:1,SPT:1,NAV:1,SEAS:1,SPER:period});
  const w=new World(cfg,seed);
  const brain=mode==='adaptive'?new (require('./brain').Brain11)(cfg,w,seed):
    new Brain10(cfg,w,seed,{...genome,memory:mode==='long'?120:64});
  const m=brain.planner, expert=m.expert;
  // Пассивный журнал. Модель не видит накопленные записи.
  let signal='';
  const observe=expert.observe.bind(expert);
  expert.observe=bit=>{signal+=bit;return observe(bit);};
  for(let t=0;t<cfg.ROUNDS;t++) brain.step();
  const {comfort,seas,deaths}=w.result();
  return {seed,mode,period,comfort,share:seas.deliverShare??0,winter:seas.winterDeaths,deaths,
    loss:m.stats.loss/m.stats.forecasts,signal,resources:expert.summary?.()};
}
if(require.main===module) console.log(JSON.stringify(run(+process.argv[2],process.argv[3])));
module.exports={run,periods};
