'use strict';
const {Memory,H}=require('./memory');

// Конкуренция моделей. Ответ за прогноз получаем только H блоков спустя.
// Забывание даёт проигравшему эксперту возможность вернуться.
class Ensemble {
  constructor(genome) {
    this.memory=new Memory(genome);
    this.loss=[0,0,0];
    this.pending=[];
    this.count=0;
    this.ones=0;
  }
  observe(bit) {
    const periodic=this.memory.observe(bit);
    if(this.pending.length===H) {
      const due=this.pending.shift();
      for(let j=0;j<3;j++)
        this.loss[j]=.98*this.loss[j]+(due[j]-bit)**2;
    }
    this.ones+=bit;
    this.count++;
    const predictions=[periodic,this.ones/this.count,bit];
    this.pending.push(predictions);
    const weights=this.loss.map(l=>Math.exp(-l));
    const total=weights.reduce((a,b)=>a+b);
    return predictions.reduce((p,v,j)=>p+v*weights[j]/total,0);
  }
}
module.exports={Ensemble};
