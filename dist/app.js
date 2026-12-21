(function(){
"use strict";
const D=Decision,$=id=>document.getElementById(id),KEY="decision-compass-v2",LEGACY_KEY="decision-compass-v1",colors=["#087d76","#5477bd","#d29436","#9755ac","#c45d63","#598b52","#547d8d","#6159b6"];
const valid=x=>x&&typeof x.title==="string"&&Array.isArray(x.options)&&x.options.length&&Array.isArray(x.criteria)&&x.criteria.length&&x.scores;
const newId=()=>Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10);
const record=data=>({id:newId(),updatedAt:new Date().toISOString(),data});
let history=[],activeId,s,selected,scenario,storageOK=true;
try{
 let raw=localStorage.getItem(KEY);
 if(raw){let x=JSON.parse(raw);if(Array.isArray(x.decisions)){history=x.decisions.filter(r=>r&&typeof r.id==="string"&&valid(r.data));activeId=x.activeId}}
 if(!history.length){let legacy=localStorage.getItem(LEGACY_KEY);if(legacy){let old=JSON.parse(legacy);if(valid(old))history=[record(old)]}}
}catch(e){storageOK=false}
if(!history.length)history=[record(D.example())];
if(!history.some(r=>r.id===activeId))activeId=history[0].id;
s=history.find(r=>r.id===activeId).data;
const name=x=>x.name.trim()||"Unnamed";
const el=(tag,cls,text)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const clear=e=>e.replaceChildren();
const color=id=>colors[s.options.findIndex(x=>x.id===id)%colors.length];
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify({activeId,decisions:history}));storageOK=true}catch(e){storageOK=false}
 $("save-status").textContent=storageOK?"✓ Saved on this device":"Local saving unavailable — export your work";
}
function save(){let r=history.find(r=>r.id===activeId);r.data=s;r.updatedAt=new Date().toISOString();persist();renderHistory()}
function renderHistory(){
 let list=$("history-list");clear(list);$("history-count").textContent=history.length+" saved";
 $("delete-decision").disabled=history.length<=1;
 $("delete-decision").title=history.length<=1?"Keep at least one decision. Create another before deleting this one.":"Delete the selected decision";
 [...history].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).forEach(r=>{
  let active=r.id===activeId,btn=el("button","history-card"+(active?" current":""));btn.setAttribute("aria-pressed",String(active));
  let title=el("span","history-title",r.data.title.trim()||"Untitled decision");
  let top=el("span","history-top");top.append(title);if(active)top.append(el("span","current-label","Open"));
  let meta=el("span","history-meta",r.data.options.length+" options · "+r.data.criteria.length+" criteria");
  let ranked=D.rank(r.data),leaders=D.leaders(ranked),result=leaders.length===1?"Leads: "+leaders[0].name+" ("+leaders[0].score.toFixed(2)+"/10)":leaders.length>1?"Tied leaders":"No active weights";
  let date=new Date(r.updatedAt),dateText=Number.isNaN(date.getTime())?"":date.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
  btn.append(top,meta,el("span","history-result",result),el("span","history-date",dateText?"Edited "+dateText:""));
  btn.onclick=()=>{if(active)return;openDecision(r.id)};list.append(btn)
 })
}
function openDecision(id){
 let r=history.find(r=>r.id===id);if(!r)return;
 activeId=id;s=r.data;selected=undefined;scenario=undefined;renderAll();persist();renderHistory();
}
function addDecision(data){let r=record(data);history.push(r);openDecision(r.id)}
function numInput(v,max,label,oninput){let e=el("input");e.type="number";e.min=0;e.max=max;e.step="any";e.value=v;e.setAttribute("aria-label",label);e.addEventListener("input",()=>{if(e.value==="")return;let n=D.clamp(e.value,0,max);if(Number(e.value)!==n)e.value=n;v=n;oninput(n)});e.addEventListener("blur",()=>{if(e.value===""){e.value=v;oninput(v)}});return e}
function textInput(v,label,oninput){let e=el("input");e.type="text";e.value=v;e.maxLength=100;e.setAttribute("aria-label",label);e.addEventListener("input",()=>oninput(e.value));return e}
function removeBtn(label,disabled,fn){let b=el("button","remove","×");b.setAttribute("aria-label",label);b.title=label;b.disabled=disabled;b.onclick=fn;return b}
function changed(){save();updateResults()}
function renderEditors(){
 $("title").value=s.title;
 $("example-banner").firstElementChild.replaceChildren(el("strong",null,s.example?"Illustrative example":"Your decision"),el("span",null,s.example?" Try this laptop comparison, or start a new decision without losing this example.":" Your options and scores are saved in your decision history."));
 let target=$("options");clear(target);
 s.options.forEach((o,i)=>{let row=el("div","option-row"), dot=el("span","option-dot");dot.style.background=color(o.id);row.append(dot,textInput(o.name,"Option "+(i+1)+" name",v=>{o.name=v;renderMatrix();changed()}),removeBtn("Remove "+name(o),s.options.length===1,()=>{D.removeOption(s,o.id);renderAll();save()}));target.append(row)});
 target=$("criteria");clear(target);
 s.criteria.forEach((c,i)=>{let row=el("div","criterion-row"),share=el("span","share");share.dataset.id=c.id;row.append(textInput(c.name,"Criterion "+(i+1)+" name",v=>{c.name=v;renderMatrix();renderSensitivitySelect();changed()}),numInput(c.weight,100,"Importance of "+name(c),v=>{c.weight=v;scenario=undefined;changed()}),share,removeBtn("Remove "+name(c),s.criteria.length===1,()=>{D.removeCriterion(s,c.id);scenario=undefined;renderAll();save()}));target.append(row)});
 renderMatrix();renderSensitivitySelect()
}
function renderMatrix(){let t=el("table"),head=el("thead"),tr=el("tr");tr.append(el("th",null,"Option"));s.criteria.forEach(c=>tr.append(el("th",null,name(c))));head.append(tr);t.append(head);let body=el("tbody");s.options.forEach(o=>{let r=el("tr");r.append(el("td",null,name(o)));s.criteria.forEach(c=>{let cell=el("td");cell.append(numInput(D.getScore(s,o.id,c.id),10,name(o)+" — "+name(c),v=>{(s.scores[o.id]??={})[c.id]=v;changed()}));r.append(cell)});body.append(r)});t.append(body);t.style.minWidth=Math.max(400,145+s.criteria.length*105)+"px";$("matrix").replaceChildren(t)}
function renderSensitivitySelect(){let sel=$("sensitivity-criterion");if(!s.criteria.some(c=>c.id===selected)){selected=s.criteria[0].id;scenario=undefined}clear(sel);s.criteria.forEach(c=>{let opt=el("option",null,name(c));opt.value=c.id;sel.append(opt)});sel.value=selected}
function renderAll(){renderEditors();updateResults()}
function updateResults(){
 let w=D.weights(s),r=D.rank(s),best=D.leaders(r),sum=D.total(s);
 document.querySelectorAll(".share").forEach((e,i)=>e.textContent=(w[i]*100).toFixed(1)+"%");
 $("weight-total").textContent=Number(sum.toFixed(2)).toString();
 let win=$("winner");clear(win);clear($("rankings"));clear($("margin"));clear($("calculation"));
 if(!r.length){win.append(el("p","empty","Set at least one criterion weight above zero to calculate rankings."));$("calculation").append(el("p","calc","No calculation is possible with zero combined weight."))}
 else {
 let card=el("div","winner");card.append(el("div","kicker",best.length>1?"TIED FOR FIRST":"CURRENT RECOMMENDATION"),el("h3",null,best.map(o=>o.name).join(" / ")));let score=el("div","winner-score",r[0].score.toFixed(2));score.append(el("small",null," / 10"));card.append(score);win.append(card);
 r.forEach((o,i)=>{let item=el("div","rank-item"),row=el("div","rank-label"),label=el("span"),number=el("span","rank-num",i&&Math.abs(o.score-r[i-1].score)<1e-10?"=":"#"+(i+1));label.append(number,document.createTextNode(o.name));row.append(label,el("span",null,o.score.toFixed(2)));let bar=el("div","bar"),fill=el("span");fill.style.width=(o.score*10)+"%";fill.style.background=color(o.id);bar.append(fill);item.append(row,bar);$("rankings").append(item)});
 let margin=best.length>1?"The top options are tied. Revisit your scores or priorities.":r.length>1?"Lead over second place: "+(r[0].score-r[1].score).toFixed(2)+" points.":"Add another option to compare.";
 $("margin").append(el("div","margin-note",margin));
 let leader=r[0],terms=s.criteria.map(c=>D.getScore(s,leader.id,c.id)+" × "+c.weight);
 let calc=el("div","calc");calc.append(el("strong",null,"For "+leader.name+":"),el("div",null,"("+terms.join(" + ")+") ÷ "+sum+" = "+leader.score.toFixed(2)));$("calculation").append(calc);
 }
 updateSensitivity(w,r);
}
function updateSensitivity(w,r){
 let i=s.criteria.findIndex(c=>c.id===selected),base=(w[i]||0)*100,rest=D.total(s)-(s.criteria[i]?.weight||0),available=D.total(s)>0&&rest>0&&s.criteria.length>1;
 let slider=$("sensitivity-range");if(scenario===undefined||!available)scenario=base;slider.value=scenario;slider.disabled=!available;$("reset-sensitivity").disabled=!available;$("scenario-percent").textContent=scenario.toFixed(1)+"%";
 let output=$("scenario-result"),chart=$("chart");clear(output);clear(chart);
 if(!available){output.append(el("p","empty","Sensitivity needs positive weight on at least one other criterion. Choose another criterion or adjust your weights."));return}
 let rr=D.rank(s,D.weights(s,selected,scenario)),best=D.leaders(rr),original=D.leaders(r),same=best.map(o=>o.id).sort().join()===original.map(o=>o.id).sort().join();
 let box=el("div","scenario"+(same?"":" changed"));box.append(el("strong",null,same?"Recommendation unchanged":"Recommendation changes"),el("span",null,best.map(o=>o.name).join(" / ")+" · "+rr[0].score.toFixed(2)+"/10"));output.append(box);
 // Graph linear endpoint scores for each option as selected weight varies.
 let ns="http://www.w3.org/2000/svg";let svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 340 170");svg.setAttribute("class","chart");svg.setAttribute("role","img");svg.setAttribute("aria-label","Option scores from zero to one hundred percent selected criterion weight");
 const node=(tag,attrs,text)=>{let e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;svg.append(e);return e};
 const x=p=>34+p*2.94,y=v=>140-v*12.8;
 [0,2.5,5,7.5,10].forEach(v=>{node("line",{x1:34,x2:328,y1:y(v),y2:y(v),stroke:"#dbe4e4"});node("text",{x:27,y:y(v)+4,"text-anchor":"end",fill:"#59717a","font-size":10},v)});
 [0,25,50,75,100].forEach(p=>node("text",{x:x(p),y:157,"text-anchor":"middle",fill:"#59717a","font-size":10},p+"%"));
 node("line",{x1:x(base),x2:x(base),y1:12,y2:140,stroke:"#82999f","stroke-width":1.5,"stroke-dasharray":"4 4"});
 const r0=D.rank(s,D.weights(s,selected,0)),r100=D.rank(s,D.weights(s,selected,100));
 s.options.forEach(o=>{let a=r0.find(v=>v.id===o.id),b=r100.find(v=>v.id===o.id);node("line",{x1:x(0),x2:x(100),y1:y(a.score),y2:y(b.score),stroke:color(o.id),"stroke-width":2.5,"stroke-linecap":"round"});node("circle",{cx:x(scenario),cy:y(rr.find(v=>v.id===o.id).score),r:4,fill:color(o.id),stroke:"#fff","stroke-width":1.5})});
 node("line",{x1:x(scenario),x2:x(scenario),y1:12,y2:140,stroke:"#172d36","stroke-width":1,"stroke-dasharray":"2 3"});chart.append(svg);
 let legend=el("div","legend");s.options.forEach(o=>{let l=el("span"),dot=el("i");dot.style.background=color(o.id);l.append(dot,document.createTextNode(name(o)));legend.append(l)});chart.append(legend,el("p","hint","Dashed gray line: current weight ("+base.toFixed(1)+"%). Dotted dark line: scenario."));
}
$("title").oninput=e=>{s.title=e.target.value;save()};
$("add-option").onclick=()=>{D.addOption(s);renderAll();save();$("options").lastElementChild.querySelector("input").focus()};
$("add-criterion").onclick=()=>{D.addCriterion(s);scenario=undefined;renderAll();save();$("criteria").lastElementChild.querySelector("input").focus()};
$("sensitivity-criterion").onchange=e=>{selected=e.target.value;scenario=undefined;updateResults()};
$("sensitivity-range").oninput=e=>{scenario=Number(e.target.value);updateResults()};
$("reset-sensitivity").onclick=()=>{scenario=undefined;updateResults()};
$("new").onclick=()=>{addDecision(D.blank());$("title").focus()};
$("example").onclick=()=>addDecision(D.example());
$("duplicate").onclick=()=>{let copy=JSON.parse(JSON.stringify(s));copy.title=(copy.title.trim()||"Untitled decision")+" (copy)";addDecision(copy);$("title").focus()};
$("delete-decision").onclick=()=>{
 if(history.length<=1||!confirm('Delete "'+(s.title.trim()||"Untitled decision")+'"? This removes it from this device.'))return;
 history=history.filter(r=>r.id!==activeId);
 let next=[...history].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];openDecision(next.id)
};
$("export").onclick=()=>{let blob=new Blob([D.summary(s)],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=(s.title.replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"").slice(0,70)||"decision")+"-summary.txt";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
renderAll();persist();renderHistory();
})();
