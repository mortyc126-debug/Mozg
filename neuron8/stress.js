'use strict';
const {stream}=require('../neuron5/src/rng');
const {H,replay}=require('./memory');
const {Ensemble}=require('./ensemble');
function stress(seed) {
  const r=stream(seed,'стресс памяти');
  let s='',phase=r(),period;
  for(let t=0;t<400;t++) {
    if(t%100===0) period=22+2*Math.floor(20*r());
    phase=(phase+1/period)%1;
    s+=Number((phase<.5)!==(r()<.08));
  }
  return s;
}
function evaluate(signal,genome) {
  const learner=new Ensemble(genome);
  const predictions=Array.from(signal,x=>learner.observe(Number(x)));
  let loss=0;
  for(let i=200;i<400;i++) loss+=(predictions[i-H]-Number(signal[i]))**2;
  return {...replay(signal,genome),ensemble:loss/200};
}
module.exports={stress,evaluate};
