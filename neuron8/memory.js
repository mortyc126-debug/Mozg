'use strict';
// Время измеряется блоками по 100 тактов. Для каждого лага оценка
// обновляется только после наблюдения фактического следующего бита.
const H=5;
class Memory {
  constructor({depth,decay,k}) {
    if(!Number.isInteger(depth)||depth<8||depth>128||!(decay>0&&decay<1)||
       !Number.isInteger(k)||k<1||k>depth-H+1) throw Error('Параметры памяти');
    this.depth=depth;
    this.decay=decay;
    this.k=k;
    this.history=[];
    this.loss=new Float64Array(depth+1).fill(.5);
    this.lag=null;
  }
  observe(bit) {
    if(bit!==0 && bit!==1) throw Error('Ожидался бит');
    const h=this.history;
    for(let d=H;d<=h.length;d++)
      this.loss[d]=this.decay*this.loss[d]+(1-this.decay)*Math.abs(bit-h[h.length-d]);
    h.push(bit);
    if(h.length>this.depth) h.shift();
    const lags=[];
    for(let d=H;d<=h.length;d++) lags.push(d);
    lags.sort((a,b)=>this.loss[a]-this.loss[b]);
    this.lag=lags[0]??null;
    if(!lags.length) return .5;
    let sum=0;
    for(const d of lags.slice(0,this.k)) {
      const error=Math.min(.5,this.loss[d]);
      sum+=h[h.length+H-1-d]?1-error:error;
    }
    return sum/Math.min(lags.length,this.k);
  }
}
function replay(signal,genome) {
  const m=new Memory(genome);
  let error=0,hold=0,freq=0,ones=0,n=0;
  for(let t=0;t<signal.length;t++) {
    const bit=Number(signal[t]), p=m.observe(bit);
    ones+=bit;
    const target=t+H;
    if(target<signal.length/2||target>=signal.length) continue;
    const y=Number(signal[target]);
    error+=(p-y)**2;
    hold+=(bit-y)**2;
    freq+=(ones/(t+1)-y)**2;
    n++;
  }
  if(!n) throw Error('Короткая запись');
  return {error:error/n,hold:hold/n,freq:freq/n,lag:m.lag};
}
module.exports={Memory,replay,H};
