'use strict';
const {Brain10}=require('../neuron10/brain');
const genome=require('../neuron10/genome.json');
const {Adaptive}=require('./adaptive');

class Brain11 extends Brain10 {
  constructor(cfg,world,seed) {
    super(cfg,world,seed,genome);
    const expert=this.planner.expert=new Adaptive();
    // Базовые 64 блока уже учитывает Brain10. Доплата за расширение
    // начисляется также во время испытания, даже если его отменят.
    this.organs.push({sense:B=>{
      if(B.t%50===0) B.led.work(null,10*expert.extraWork);
    }});
  }
}
module.exports={Brain11};
