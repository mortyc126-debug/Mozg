'use strict';
const {Brain7}=require('../neuron7/brain');
const {Model}=require('../neuron9/model');
const {Ensemble}=require('../neuron8/ensemble');

const axes={
  stops:[1,2], memory:[64,96,120], decay:[.8,.95,.98],
  horizon:[80,140,220], risk:[.5,1,2], gain:[.75,1,1.5,2]
};
function validate(g) {
  for(const [key,values] of Object.entries(axes))
    if(!values.includes(g[key])) throw Error('Некорректный ген '+key);
}
class Planner extends Model {
  constructor(cfg,g) {
    super(cfg);
    validate(g);
    this.g={...g};
    this.expert=new Ensemble({depth:g.memory,decay:g.decay,k:1});
    this.p=.5;
    this.sum=0;
    this.count=0;
    this.queue=[];
    this.stats.forecasts=0;
    this.stats.loss=0;
    this.stats.holdLoss=0;
  }
  senseSignal(x) {
    this.sum+=x;
    if(++this.count%50!==0) return;
    const bit=Number(this.sum/50>.04);
    this.sum=0;
    if(this.queue.length===5) {
      const [old,held]=this.queue.shift();
      if(this.count>20000) {
        this.stats.forecasts++;
        this.stats.loss+=(bit-old)**2;
        this.stats.holdLoss+=(bit-held)**2;
      }
    }
    this.p=this.expert.observe(bit);
    this.queue.push([this.p,bit]);
  }
  // Перед возможным дефицитом пищи дороже оказаться голодным в конце пути.
  // Вода остаётся в расчёте всегда. Состояние реального тела не меняется.
  imagine(route) {
    const {horizon,risk}=this.g;
    const body=this.level.slice();
    let time=0,cost=0;
    const advance=dt=>{
      const n=Math.min(dt,horizon-time);
      const left=Math.min(...body)/this.decay;
      if(left<=n) {time+=left;return false;}
      const drain=n*this.decay;
      for(let j=0;j<2;j++) {
        const d=1-body[j];
        cost+=n*(d*d+d*drain+drain*drain/3);
        body[j]-=drain;
      }
      time+=n;
      return true;
    };
    for(let k=0;k<route.length;k++) {
      const i=route[k];
      const dt=k?this.travel[route[k-1]][i]:
        5+Math.max(0,this.scale*Math.log(3/Math.max(.03,this.smell[i])))/this.speed;
      if(!advance(dt)) return -2000+time;
      if(time>=horizon) break;
      for(let j=0;j<2;j++) if(body[j]<.88)
        body[j]+=this.yield[i][j]*Math.min(.5,1-body[j]);
    }
    if(!advance(horizon)) return -2000+time;
    const probability=this.neutral ? .5 : this.p;
    const reserve=risk*(1-probability)*horizon*(1-body[0])**2;
    return -cost-reserve;
  }
}

class Brain10 extends Brain7 {
  constructor(cfg,w,seed,g) {
    super(cfg,w,seed,[]);
    const I=w.innate;
    const pairs=[[I.fl,I.fr],[I.wl,I.wr],[I.dl,I.dr]];
    const m=this.planner=new Planner(cfg,g);
    const forecast=this.bus.add('прогноз',null,'запах через 250',0);
    const port=this.bus.add('план',null,'маршрут',0);
    this.organs.push({sense:B=>{
      const v=B.bus.val,read=i=>v[B.nerve[i]];
      const smells=pairs.map(([l,r])=>(read(l)+read(r))/2);
      m.senseSignal(smells[0]);
      v[forecast]=m.p;
      v[port]=0;
      const died=v[B.comfort]<-18;
      m.observe([read(I.e),read(I.h)],smells,died);
      B.led.work(null,40+(B.t%50===0?10*m.g.memory:0));
      if(died||!B.map.done||read(I.cr)>.5) {m.ttl=0;return;}
      if(m.ttl<=0) {
        const old=m.stats.branches;
        m.target=m.choose(m.g.stops);
        B.led.work(null,300*(1+m.stats.branches-old));
        m.ttl=12;
      }
      m.ttl--;
      if(m.target<0) return;
      const [l,r]=pairs[m.target];
      v[port]=m.g.gain*cfg.GF*(read(l)-read(r));
      v[B.course]+=v[port];
      m.stats.actions++;
    }});
  }
}
module.exports={Brain10,Planner,axes,validate};
