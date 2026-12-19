'use strict';
const {Brain7}=require('../neuron7/brain');
const {Model}=require('./model');
class Brain9 extends Brain7 {
  constructor(cfg,world,seed,mode) {
    super(cfg,world,seed,[]);
    const I=world.innate;
    const pairs=[[I.fl,I.fr],[I.wl,I.wr],[I.dl,I.dr]];
    const m=this.planner=new Model(cfg);
    const depth=mode==='two'?2:1;
    const port=this.bus.add('план',null,'маршрут',0);
    this.organs.push({sense:B=>{
      const v=B.bus.val,read=i=>v[B.nerve[i]];
      v[port]=0;
      const died=v[B.comfort]<-18;
      m.observe([read(I.e),read(I.h)],pairs.map(([l,r])=>(read(l)+read(r))/2),died);
      B.led.work(null,40);
      if(died||!B.map.done||read(I.cr)>.5) {m.ttl=0;return;}
      if(m.ttl<=0) {
        const old=m.stats.branches;
        m.target=m.choose(depth);
        B.led.work(null,300*(1+m.stats.branches-old));
        m.ttl=12;
      }
      m.ttl--;
      if(m.target<0) return;
      const [l,r]=pairs[m.target];
      v[port]=cfg.GF*(read(l)-read(r));
      v[B.course]+=v[port];
      m.stats.actions++;
    }});
  }
}
module.exports={Brain9};
