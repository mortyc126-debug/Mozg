'use strict';
// Запускаем ту же жизнь и записываем первое расхождение при двух доступных целях.
const {Model}=require('./model');
const {run}=require('./run');
const seed=Number(process.argv[2]||801);
const choose=Model.prototype.choose;
let example;
Model.prototype.choose=function(depth) {
  const prev=this.stats.changed;
  const result=choose.call(this,depth);
  if(!example && this.stats.changed>prev) {
    const ids=[0,1,2].filter(i=>this.smell[i]>.045&&Math.max(...this.yield[i])>.12);
    const routes=[[],...ids.map(i=>[i]),...ids.flatMap(i=>ids.filter(j=>i!==j).map(j=>[i,j]))];
    example=structuredClone({seed,plan:this.stats.plans,level:this.level,smell:this.smell,
      yield:this.yield,travel:this.travel,first:result,
      scores:routes.map(route=>({route,score:this.imagine(route)}))});
  }
  return result;
};
const actual=run(seed,'two');
if(!example) throw Error('В этом мире не было смены решения');
console.log(JSON.stringify({example,actual},null,2));
