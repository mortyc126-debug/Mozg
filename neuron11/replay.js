'use strict';
const {Adaptive,fixed}=require('./adaptive');
const {H}=require('../neuron8/memory');
const {stream}=require('../neuron5/src/rng');
const modes=['short','long','adaptive'];
function replay(signal,mode) {
  if(!modes.includes(mode)||!/^[01]+$/.test(signal)||signal.length<2*H) throw Error('Неверные данные');
  const model=mode==='adaptive'?new Adaptive():fixed(mode==='short'?64:120);
  const pending=[];
  let sum=0,n=0;
  for(let i=0;i<signal.length;i++) {
    const bit=Number(signal[i]);
    if(pending.length===H) {
      const expected=pending.shift();
      if(i>=signal.length/2) {sum+=(expected-bit)**2; n++;}
    }
    pending.push(model.observe(bit));
  }
  return {loss:sum/n,...model.summary?.()};
}
// На 500-м блоке меняется ритм или начинается шум.
// Эти записи не входят в оценку полезности для тела.
function stress(kind,seed) {
  const rand=stream(seed,'проверка памяти');
  const offset=Math.floor(rand()*96);
  let signal='';
  for(let t=0;t<1600;t++) {
    const slow=Number((t+offset)%96<48),fast=Number((t+offset)%50<25);
    let bit;
    switch(kind) {
      case 'flat': bit=1;break;
      case 'noise': bit=Number(rand()<.5);break;
      case 'slow-fast': bit=t<500?slow:fast;break;
      case 'fast-slow': bit=t<500?fast:slow;break;
      case 'slow-noise': bit=t<500?slow:Number(rand()<.5);break;
      default: throw Error(kind);
    }
    signal+=bit;
  }
  return signal;
}
module.exports={modes,replay,stress};
