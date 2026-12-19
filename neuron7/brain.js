'use strict';
const {Brain6} = require('../neuron6/brain');
const {World} = require('../neuron5/src/world');
const {make} = require('../neuron5/src/config');

// Нейрон получает предложение поворота и сигнал контекста.
// Источники: еда, вода, хищник, стена, два плана навигатора, курс эпизода.
function validate(genes) {
  if (!Array.isArray(genes) || genes.length > 8) throw Error('Размер генома');
  for (const {src,gate,w,lag} of genes)
    if (![src,gate].every(Number.isInteger) || src<0 || src>6 || gate<0 || gate>4 ||
        !Number.isFinite(w) || Math.abs(w)>3 || ![0,.4,.7].includes(lag))
      throw Error('Неверная связь');
}

class Brain7 extends Brain6 {
  constructor(cfg,world,seed,genes) {
    super(cfg,world,seed);
    validate(genes);
    if (!cfg.NAV || !cfg.SEAS || !cfg.BG) throw Error('Нужны NAV, SEAS, BG');
    const I = world.innate;
    const ports = [...this.stem.props,...this.nav.props,this.course];
    if (ports.length!==7) throw Error('Состав шины изменился');
    this.cells = genes.map(g=>({...g, state:0,port:ports[g.src]}));
    this.inputs = [1,0,0,0,0];
    this.body = I;
  }
  drive(k,v) {
    if (k===this.map.m && this.map.done && this.cells.length) {
      const x=this.inputs, I=this.body, b=this.bus.val;
      x[1]=1-b[this.nerve[I.e]];
      x[2]=1-b[this.nerve[I.h]];
      x[3]=Number(b[this.nerve[I.cr]]>.5);
      x[4]=1-x[3];
      let extra=0;
      for(const c of this.cells) {
        c.state=c.lag*c.state+(1-c.lag)*Math.tanh(b[c.port]);
        extra+=c.w*c.state*x[c.gate];
      }
      this.led.work(null,8*this.cells.length);
      v+=this.map.sign*extra;
    }
    super.drive(k,v);
  }
}
function run(seed,genes,fast=false) {
  const cfg=make({BG:1,NAV:1,SEAS:1,...(fast?{ROUNDS:12000}:
    {SPEAK:1,SPX:1,MAP:0,HLAG:10,INV:1,SPT:1})});
  const w=new World(cfg,seed), brain=new Brain7(cfg,w,seed,genes);
  if(fast) brain.organs=brain.organs.filter(o=>o!==brain.cortex && o!==brain.hippo);
  for(let i=0;i<cfg.ROUNDS;i++) brain.step();
  const {comfort,seas}=w.result();
  return {seed,comfort,share:seas.deliverShare??0,winter:seas.winterDeaths};
}
module.exports={run,validate,Brain7};
