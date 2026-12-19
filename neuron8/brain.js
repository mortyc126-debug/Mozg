'use strict';
const {Brain7}=require('../neuron7/brain');
const {Memory}=require('./memory');

class Brain8 extends Brain7 {
  constructor(cfg,world,seed,genome) {
    super(cfg,world,seed,[]);
    const Model=genome.adaptive ? require('./ensemble').Ensemble : Memory;
    const m=this.memory=new Model(genome);
    const I=world.innate;
    const pairs=[[I.fl,I.fr],[I.wl,I.wr],[I.dl,I.dr]];
    const port=this.forecast=this.bus.add('прогноз',null,'запах через 500',0);
    this.bus.val[port]=.5;
    this.actions=0;
    let sum=0;
    this.organs.push({sense:B=>{
      const v=B.bus.val,read=i=>v[B.nerve[i]];
      sum+=(read(I.fl)+read(I.fr))/2;
      if(B.t%100===0) {
        const bit=Number(sum/100>.04);
        const prediction=m.observe(bit);
        v[port]=genome.hold?bit:prediction;
        sum=0;
        B.led.work(null,10*genome.depth);
      }
      if(read(I.cr)>.5||read(I.e)>.8||v[port]>=.5) return;
      const places=B.episodes.places;
      let best=-1,score=0;
      for(let j=0;j<places.length;j++) {
        const p=places[j],s=p.paid/(p.tries+2);
        if(p.paid>=2&&s>score) {best=j;score=s;}
      }
      if(best<0) return;
      const [l,r]=pairs[best];
      v[B.course]+=cfg.GF*(1-read(I.e))*(read(l)-read(r));
      this.actions++;
    }});
  }
}
module.exports={Brain8};
