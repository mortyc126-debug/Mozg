'use strict';
const {Ensemble}=require('../neuron8/ensemble');
const {H}=require('../neuron8/memory');
const genome=require('../neuron10/genome.json');
const BASE=64, MAX=120, WINDOW=100, RENT=.0001;
const fixed=depth=>new Ensemble({depth,decay:genome.decay,k:1});

// Одна временная клетка на гипотезу о задержке. Общая история хранится один раз.
class Detector {
  constructor(lag) {
    this.lag=lag;
    this.misses=0;
  }
  learn(previous,bit) {
    if(previous!==bit) this.misses++;
  }
}

class Adaptive {
  constructor() {
    this.short=fixed(BASE);
    this.t=0;
    this.recent=[];
    this.last=[];
    this.nextCheck=128;
    this.phase='idle';
    this.events=[];
    this.historySum=0;
    this.cellSum=0;
    this.extraWork=0;
    this.probeRent=0;
    this.accepted=0;
    this.released=0;
    this.clear();
  }
  clear() {
    this.phase='idle';
    this.extra=[];
    this.cells=[];
    this.pending=[];
    this.start=0;
    this.resetScore();
  }
  resetScore() {
    this.pairs=0;
    this.normal=0;
    this.test=0;
    this.bill=0;
  }
  // Перед добавлением текущего бита d=1 означает последнее наблюдение.
  past(d) {
    const h=this.short.memory.history;
    return d<=h.length?h[h.length-d]:this.extra[this.extra.length+h.length-d];
  }
  open(loss) {
    this.phase='search';
    this.start=this.t;
    this.cells=Array.from({length:MAX-BASE},(_,i)=>new Detector(BASE+i+1));
    this.events.push({t:this.t,event:'open',loss});
  }
  nominate() {
    const best=this.cells.reduce((a,b)=>a.misses<=b.misses?a:b);
    this.cells=[best];
    this.extra=this.extra.slice(-(best.lag-BASE));
    this.phase='trial';
    this.events.push({t:this.t,event:'trial',lag:best.lag,misses:best.misses});
  }
  settle() {
    const gain=this.normal-this.test-this.bill;
    const trial=this.phase==='trial';
    const keep=gain>.01*this.normal;
    this.events.push({t:this.t,event:keep?(trial?'accept':'keep'):(trial?'reject':'release'),
      lag:this.cells[0].lag,short:this.normal/WINDOW,extended:this.test/WINDOW,rent:this.bill/WINDOW});
    if(!keep) {
      if(!trial) this.released++;
      this.clear();
      this.nextCheck=this.t+128;
    } else {
      if(trial) this.accepted++;
      this.phase='active';
      this.resetScore();
    }
  }
  observe(bit) {
    if(bit!==0&&bit!==1) throw Error('Ожидался бит');
    this.t++;
    // Оценка короткого прогноза строго в момент появления ответа.
    if(this.last.length===H) {
      this.recent.push((this.last.shift()-bit)**2);
      if(this.recent.length>64) this.recent.shift();
    }
    if(this.phase==='idle' && this.t>=this.nextCheck) {
      const loss=this.recent.reduce((s,x)=>s+x,0)/this.recent.length;
      if(loss>.065) this.open(loss);
      else this.nextCheck=this.t+16;
    }
    const cap=this.cells.length===0?BASE:this.cells[this.cells.length-1].lag;
    const units=cap-BASE+this.cells.length;
    this.extraWork=units;
    this.historySum+=cap;
    this.cellSum+=this.cells.length;
    this.bill+=RENT*units;
    if(this.phase==='search'||this.phase==='trial') this.probeRent+=RENT*units;
    if(this.phase==='search' && this.t-this.start>=MAX-BASE) {
      for(const cell of this.cells) cell.learn(this.past(cell.lag),bit);
    }
    if(this.cells.length) {
      this.extra.push(this.short.memory.history[0]);
      if(this.extra.length>cap-BASE) this.extra.shift();
    }
    const p=this.short.observe(bit);
    this.last.push(p);
    if(this.phase==='search' && this.t-this.start===MAX-BASE+WINDOW-1) this.nominate();
    if(this.cells.length!==1) return p;
    // Для испытания засчитываются только новые прогнозы, сделанные после отбора.
    if(this.pending.length===H) {
      const [old,extended]=this.pending.shift();
      this.normal+=(old-bit)**2;
      this.test+=(extended-bit)**2;
      if(++this.pairs===WINDOW) this.settle();
    }
    if(this.phase==='idle') return p;
    const cell=this.cells[0];
    const expected=this.past(cell.lag-H+1);
    const error=(1+cell.misses)/(WINDOW+2);
    const forecast=expected?1-error:error;
    this.pending.push([p,forecast]);
    return this.phase==='active'?forecast:p;
  }
  summary() {
    return {depth:this.historySum/this.t,detectors:this.cellSum/this.t,
      probeRent:this.probeRent,rent:RENT*(this.historySum-BASE*this.t+this.cellSum),
      accepted:this.accepted,released:this.released,phase:this.phase,
      lag:this.cells.length===1?this.cells[0].lag:null,events:this.events};
  }
}
module.exports={Adaptive,fixed,BASE,MAX,RENT};
