(function(g){
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):min));
const uid=()=>Math.random().toString(36).slice(2,11);
const example=()=>({title:"Choosing a development laptop",example:true,options:[{id:"a",name:"Laptop A · Everyday"},{id:"b",name:"Laptop B · Pro"},{id:"c",name:"Laptop C · Portable"}],criteria:[{id:"cost",name:"Affordability",weight:30},{id:"perf",name:"Performance",weight:40},{id:"battery",name:"Battery life",weight:20},{id:"port",name:"Portability",weight:10}],scores:{a:{cost:9,perf:6,battery:7,port:6},b:{cost:5,perf:10,battery:7,port:5},c:{cost:7,perf:7,battery:9,port:10}}});
const blank=()=>({title:"Untitled decision",example:false,options:[{id:"a",name:"Option A"},{id:"b",name:"Option B"}],criteria:[{id:"x",name:"Criterion 1",weight:50},{id:"y",name:"Criterion 2",weight:50}],scores:{a:{x:5,y:5},b:{x:5,y:5}}});
const total=s=>s.criteria.reduce((n,c)=>n+clamp(c.weight,0,100),0);
const getScore=(s,o,c)=>clamp(s.scores[o]?.[c]??5,0,10);
function weights(s,selected,pct){
 let t=total(s); if(!t)return s.criteria.map(()=>0);
 if(selected===undefined)return s.criteria.map(c=>c.weight/t);
 let i=s.criteria.findIndex(c=>c.id===selected); if(i<0)return weights(s);
 let p=clamp(pct,0,100)/100, rest=t-s.criteria[i].weight;
 if(s.criteria.length===1 || !rest)return s.criteria.map((c,j)=>j===i?1:0);
 return s.criteria.map((c,j)=>j===i?p:(1-p)*c.weight/rest);
}
function rank(s,w=weights(s)){
 if(!w.some(x=>x>0))return [];
 return s.options.map((o,index)=>({id:o.id,name:o.name||"Unnamed option",index,score:s.criteria.reduce((sum,c,i)=>sum+getScore(s,o.id,c.id)*w[i],0)})).sort((a,b)=>Math.abs(b.score-a.score)<1e-10?a.index-b.index:b.score-a.score);
}
function leaders(r){return r.length?r.filter(x=>Math.abs(x.score-r[0].score)<1e-10):[]}
function addOption(s){let id=uid();s.options.push({id,name:"Option "+(s.options.length+1)});s.scores[id]=Object.fromEntries(s.criteria.map(c=>[c.id,5]));}
function addCriterion(s){let id=uid();s.criteria.push({id,name:"Criterion "+(s.criteria.length+1),weight:20});for(let o of s.options)(s.scores[o.id]??={})[id]=5;}
function removeOption(s,id){s.options=s.options.filter(o=>o.id!==id);delete s.scores[id]}
function removeCriterion(s,id){s.criteria=s.criteria.filter(c=>c.id!==id);for(let o of s.options)delete s.scores[o.id]?.[id]}
function summary(s){let r=rank(s),w=weights(s), best=leaders(r);return [s.title+(s.example?" (illustrative example)":""),"Generated: "+new Date().toLocaleString(),"","Recommendation: "+(best.length?best.map(x=>x.name).join(" / "):"No active weights"),"", "Rankings (out of 10):",...r.map((o,i)=>`${i&&Math.abs(o.score-r[i-1].score)<1e-10?"= ":i+1+". "}${o.name}: ${o.score.toFixed(2)}`),"","Criteria and effective weights:",...s.criteria.map((c,i)=>`- ${c.name}: ${c.weight} raw weight (${(w[i]*100).toFixed(2)}%)`),"","Scores (0–10; higher is better):",...s.options.map(o=>o.name+": "+s.criteria.map(c=>c.name+" = "+getScore(s,o.id,c.id)).join("; ")),"","Method: weighted score = sum(score × raw weight) / sum(raw weights). Zero-weight criteria are excluded. Rankings use unrounded results. Equal scores share the lead. Scores reflect your judgments."].join("\n")}
const api={example,blank,total,getScore,weights,rank,leaders,addOption,addCriterion,removeOption,removeCriterion,summary,clamp};if(typeof module!=="undefined")module.exports=api;else g.Decision=api;
})(typeof window!=="undefined"?window:globalThis);
