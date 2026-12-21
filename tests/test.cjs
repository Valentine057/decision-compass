const assert=require("node:assert/strict"),D=require("../dist/model.js"),vm=require("node:vm"),fs=require("node:fs");
const s=D.example(), approximate=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
let r=D.rank(s); assert.deepEqual(r.map(x=>x.id),["c","b","a"]); [7.7,7.4,7.1].forEach((x,i)=>approximate(r[i].score,x));
assert.equal(D.rank(s,D.weights(s,"perf",100))[0].id,"b");assert.equal(D.rank(s,D.weights(s,"cost",100))[0].id,"a");assert.equal(D.rank(s,D.weights(s,"port",100))[0].id,"c");
for(const c of s.criteria)for(let i=0;i<=100;i++){let w=D.weights(s,c.id,i);approximate(w.reduce((a,b)=>a+b,0),1);assert.ok(D.rank(s,w).every(x=>x.score>=0&&x.score<=10.00000000001))}
const b=D.blank();assert.equal(D.leaders(D.rank(b)).length,2);b.criteria.forEach(c=>c.weight=0);assert.equal(D.rank(b).length,0);
D.addOption(b);D.addCriterion(b);let id=b.options.at(-1).id,cid=b.criteria.at(-1).id;assert.equal(D.getScore(b,id,cid),5);D.removeOption(b,id);D.removeCriterion(b,cid);assert.equal(b.options.length,2);assert.equal(b.criteria.length,2);assert.ok(D.summary(s).includes("7.70"));
// Lightweight DOM harness to exercise the actual app's event handlers and persistence.
class E{constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.listeners={};this.value="";this.textContent=""}append(...ch){this.children.push(...ch)}replaceChildren(...ch){this.children=ch}setAttribute(k,v){this[k]=String(v)}addEventListener(k,v){this.listeners[k]=v}get firstElementChild(){return this.children[0]}get lastElementChild(){return this.children.at(-1)}querySelector(tag){return this.children.find(n=>n.tagName===tag)}focus(){}click(){this.onclick?.()}remove(){this.removed=true}}
const ids={};const html=fs.readFileSync("dist/index.html","utf8");for(let m of html.matchAll(/id="([^"]+)"/g))ids[m[1]]=new E("div");ids["example-banner"].append(new E("div"));let legacy=D.example();legacy.title="My existing laptop decision";let store={"decision-compass-v1":JSON.stringify(legacy)},exported="";
const document={getElementById:id=>ids[id],createElement:t=>new E(t),createElementNS:(_,t)=>new E(t),createTextNode:t=>({textContent:t}),querySelectorAll:q=>ids.criteria.children.flatMap(x=>x.children.filter(y=>y.className===q.slice(1))),body:new E("body")};
let sandbox={Decision:D,document,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},confirm:()=>true,Blob:class{constructor(parts){exported=parts.join("")}},URL:{createObjectURL:()=>"blob:test",revokeObjectURL(){}},setTimeout:f=>f()};
let run=()=>vm.runInNewContext(fs.readFileSync("dist/app.js","utf8"),sandbox);
const book=()=>JSON.parse(store["decision-compass-v2"]);
const stored=()=>book().decisions.find(r=>r.id===book().activeId).data;
run();assert.equal(stored().title,"My existing laptop decision");assert.equal(book().decisions.length,1);const originalId=book().activeId;assert.equal(ids.winner.children[0].children[1].textContent,"Laptop C · Portable");
ids["add-option"].click();assert.equal(stored().options.length,4);
let edit=ids.options.children[3].children[1];edit.value="New laptop";edit.listeners.input();assert.equal(stored().options[3].name,"New laptop");
ids["add-criterion"].click();assert.equal(stored().criteria.length,5);
let weight=ids.criteria.children[4].children[1];weight.value="70";weight.listeners.input();assert.equal(stored().criteria[4].weight,70);
let score=ids.matrix.children[0].children[1].children[3].children[5].children[0];score.value="10";score.listeners.input();let snap=stored();assert.equal(snap.scores[snap.options[3].id][snap.criteria[4].id],10);
ids["sensitivity-criterion"].onchange({target:{value:"perf"}});let before=store["decision-compass-v2"];ids["sensitivity-range"].oninput({target:{value:"100"}});assert.equal(store["decision-compass-v2"],before);assert.match(ids["scenario-result"].children[0].children[1].textContent,/Laptop B/);
ids.export.click();assert.match(exported,/New laptop/);assert.match(exported,/weighted score/);
run();assert.equal(ids.options.children.length,4);ids.options.children[3].children[2].click();assert.equal(stored().options.length,3);ids.criteria.children[4].children[3].click();assert.equal(stored().criteria.length,4);
ids.new.click();const secondId=book().activeId;assert.equal(stored().example,false);assert.equal(stored().options.length,2);assert.equal(book().decisions.length,2);
ids.title.oninput({target:{value:"Choose a project"}});assert.equal(stored().title,"Choose a project");
function open(title){ids["history-list"].children.find(btn=>btn.children[0].children[0].textContent===title).click()}
open("My existing laptop decision");assert.equal(book().activeId,originalId);assert.equal(stored().options.length,3);
open("Choose a project");assert.equal(book().activeId,secondId);run();assert.equal(book().activeId,secondId);assert.equal(ids.title.value,"Choose a project");
ids.duplicate.click();assert.equal(book().decisions.length,3);assert.equal(stored().title,"Choose a project (copy)");ids["add-option"].click();assert.equal(stored().options.length,3);open("Choose a project");assert.equal(stored().options.length,2);open("Choose a project (copy)");ids["delete-decision"].click();assert.equal(book().decisions.length,2);assert.ok(!book().decisions.some(r=>r.data.title.endsWith("(copy)")));
ids.example.click();assert.equal(stored().example,true);assert.equal(book().decisions.length,3);assert.equal(book().decisions.find(r=>r.id===originalId).data.title,"My existing laptop decision");run();assert.equal(book().decisions.length,3);
console.log("PASS: legacy migration, multiple decision creation, switching, independent edits, active selection after reload, deep-copy duplication, deletion, and example creation without overwriting.");
console.log("PASS: example scores, sensitivity endpoints and 404 scenarios, ties, zero weights, option/criterion CRUD, score and weight editing, scenario isolation, local restore, summary export, new decision and reload example.");
