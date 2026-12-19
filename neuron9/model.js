'use strict';
// Приближённое расстояние по интенсивности. Масштаб датчика и скорость тела врождённые.
const distance=(s,scale)=>Math.max(0,scale*Math.log(3/Math.max(.03,s)));
const clip=x=>Math.max(0,Math.min(1,x));

class Model {
  constructor(cfg) {
    this.speed=cfg.KSPD;
    this.scale=cfg.KLAM;
    this.decay=cfg.KDEC;
    this.yield=Array.from({length:3},()=>[0,0]);
    this.travel=Array.from({length:3},()=>[36,36,36]);
    this.stats={plans:0,branches:0,changed:0,actions:0,updates:0};
    this.reset();
  }
  reset() {
    this.level=null;
    this.smell=null;
    this.near=-1;
    this.visit=null;
    this.target=-1;
    this.ttl=0;
  }
  // Одно наблюдение за вход в область сильного запаха. Сравниваем сглаженные
  // уровни до и после входа. Возрождение не даёт ложной награды.
  observe(level,smell,died) {
    if(died) this.reset();
    this.level=level.map((x,j)=>clip(this.level ? this.level[j]*.8+.2*x : x));
    this.smell=smell.map((x,j)=>this.smell ? .72*this.smell[j]+.28*x : x);
    const peak=Math.max(...smell);
    const i=smell.indexOf(peak);
    if(!this.visit && this.near<0 && peak>2.25) {
      this.near=i;
      this.visit={i,before:this.level.slice(),wait:9};
      for(let j=0;j<3;j++) if(i!==j && this.smell[j]>.06) {
        const time=6+distance(this.smell[j],this.scale)/this.speed;
        this.travel[i][j]=this.travel[j][i]=.5*(time+this.travel[i][j]);
      }
    }
    if(this.near>=0 && smell[this.near]<1.7) this.near=-1;
    if(this.visit && --this.visit.wait===0) {
      const {i,before}=this.visit;
      for(let j=0;j<2;j++) if(before[j]<.83) {
        const gain=this.level[j]-before[j];
        const outcome=gain>.12?Math.min(1,gain/Math.min(.45,1-before[j])):0;
        this.yield[i][j]=.65*this.yield[i][j]+.35*outcome;
        this.stats.updates++;
      }
      this.visit=null;
      this.ttl=0;
    }
  }
  // Прогоняем ветку в собственной копии двух потребностей, на общем горизонте.
  imagine(route) {
    const body=this.level.slice();
    let cost=0,clock=0;
    const advance=dt=>{
      const n=Math.min(140-clock,dt);
      const left=Math.min(...body)/this.decay;
      if(left<=n) {clock+=left;return false;}
      // Точный интеграл квадрата дефицита при линейном расходе.
      const drain=n*this.decay;
      for(let j=0;j<2;j++) {
        const deficit=1-body[j];
        cost+=n*(deficit**2+deficit*drain+drain**2/3);
        body[j]-=drain;
      }
      clock+=n;
      return true;
    };
    for(let k=0;k<route.length;k++) {
      const i=route[k];
      const dt=k?this.travel[route[k-1]][i]:5+distance(this.smell[i],this.scale)/this.speed;
      if(!advance(dt)) return -500+clock;
      for(let j=0;j<2;j++) if(body[j]<.88)
        body[j]+=this.yield[i][j]*Math.min(.5,1-body[j]);
    }
    return advance(140)?-cost:-500+clock;
  }
  choose(depth) {
    const options=[0,1,2].filter(i=>this.smell[i]>.045 && Math.max(...this.yield[i])>.12);
    let best=this.imagine([]),choice=-1;
    const test=route=>{
      const score=this.imagine(route);
      this.stats.branches++;
      if(score>best+1e-8) { best=score; choice=route[0]; }
    };
    for(const i of options) test([i]);
    const greedy=choice;
    if(depth===2) for(const i of options) for(const j of options) if(i!==j) test([i,j]);
    this.stats.plans++;
    if(choice!==greedy) this.stats.changed++;
    return choice;
  }
}
module.exports={Model};
