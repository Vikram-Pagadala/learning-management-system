const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('./model.js');

test('seed metrics describe sample enrollment records', () => {
  assert.deepEqual(model.dashboard(model.seed()), {learners:4,courses:4,enrolled:4,completed:1,completionRate:25});
});
test('new enrollment is immutable and duplicate and invalid IDs rejected', () => {
  const initial=model.seed();
  const next=model.enroll(initial,'l1','c2');
  assert.equal(initial.enrollments.length,4);
  assert.equal(next.enrollments.length,5);
  assert.throws(()=>model.enroll(next,'l1','c2'),/already/);
  assert.throws(()=>model.enroll(next,'fake','c2'),/valid/);
});
test('lesson completion is idempotent, reversible, and bounded', () => {
  const initial=model.seed();
  const next=model.setLesson(initial,'l1','c1',2,true);
  const twice=model.setLesson(next,'l1','c1',2,true);
  assert.deepEqual(twice,next);
  const done=model.setLesson(twice,'l1','c1',3,true);
  assert.equal(model.progress(model.lookup(done,'l1','c1')),100);
  assert.equal(model.dashboard(done).completed,2);
  assert.equal(model.progress(model.lookup(model.setLesson(done,'l1','c1',3,false),'l1','c1')),75);
  assert.throws(()=>model.setLesson(done,'l1','c1',4,true),/Invalid/);
  assert.throws(()=>model.setLesson(done,'l1','c2',0,true),/Enroll/);
});
test('persisted records round trip, corrupt records restore safe defaults', () => {
  const next=model.enroll(model.seed(),'l2','c3');
  assert.deepEqual(model.restore(JSON.stringify(next)),next);
  assert.deepEqual(model.restore('bad JSON'),model.seed());
  next.enrollments[0].completed=[99];
  assert.deepEqual(model.restore(JSON.stringify(next)),model.seed());
  const duplicates=model.seed();duplicates.enrollments.push(duplicates.enrollments[0]);
  assert.throws(()=>model.validate(duplicates),/Duplicate/);
});
test('zero enrollments do not produce invalid metrics', () => {
  assert.equal(model.dashboard({version:1,enrollments:[]}).completionRate,0);
});
test('quiz submission validates answers, scores and retains results',()=>{
  const s=model.seed(),a=model.submitQuiz(s,'l1','c1',[0,1,2],'2026-12-26T00:00:00.000Z');
  assert.equal(a.attempts.at(-1).score,3);
  assert.equal(s.attempts.length,0);
  const b=model.submitQuiz(a,'l1','c1',[1,1,0],'2026-12-27T00:00:00.000Z');
  assert.equal(b.attempts.at(-1).score,1);
  assert.equal(b.attempts.length,2);
  assert.throws(()=>model.submitQuiz(s,'l1','c2',[0,0,0]),/enrollment/);
  assert.throws(()=>model.submitQuiz(s,'l1','c1',[0,-1,2]),/valid option/);
  assert.deepEqual(model.restore(JSON.stringify(b)),b);
});
test('study plan can log a due recurring session once, then advances',()=>{
  const plan=model.setPlan(model.seed(),'l1','c1','2026-12-26',7);
  assert.equal(plan.plans[0].interval,7);
  assert.throws(()=>model.recordStudy(plan,'l1','c1','2026-12-25'),/due/);
  const later=model.recordStudy(plan,'l1','c1','2026-12-26');
  assert.equal(later.plans[0].next,'2027-01-02');
  assert.throws(()=>model.recordStudy(later,'l1','c1','2026-12-26'),/due/);
  assert.throws(()=>model.setPlan(plan,'l1','c1','2026-02-31',7),/valid date/);
  assert.deepEqual(model.restore(JSON.stringify(later)),later);
});
test('v1 state migrates; activity events are idempotent and CSV is filtered',()=>{
  const old={version:1,enrollments:model.seed().enrollments};
  const migrated=model.restore(JSON.stringify(old));
  assert.deepEqual(migrated.history,[]);
  assert.deepEqual(migrated.plans,[]);
  const changed=model.setLesson(migrated,'l1','c1',2,true);
  assert.equal(changed.history.at(-1).kind,'Lesson completed');
  assert.deepEqual(model.setLesson(changed,'l1','c1',2,true).history,changed.history);
  const csv=model.csv(changed,'alex');
  assert.match(csv,/"Alex Rivera","SQL Essentials","3","4","75"/);
  assert.doesNotMatch(csv,/Jordan Lee/);
  assert.equal(csv.trim().split('\r\n').length,2);
  const corrupt=model.submitQuiz(changed,'l1','c1',[0,1,2]);corrupt.attempts[0].score=1;
  assert.deepEqual(model.restore(JSON.stringify(corrupt)),model.seed());
});

test('dashboard course and lesson visual distributions reconcile and update',()=>{
 const start=model.seed(),chart=model.dashboardCharts(start);
 assert.equal(chart.enrollmentGroups.reduce((a,r)=>a+r.value,0),start.enrollments.length);
 assert.equal(chart.courseCounts.reduce((a,r)=>a+r.value,0),start.enrollments.length);
 assert.equal(chart.lessons.done+chart.lessons.remaining,chart.lessons.total);
 const changed=model.setLesson(start,'l1','c1',2,true);
 assert.equal(model.dashboardCharts(changed).lessons.done,chart.lessons.done+1);
 const empty=model.dashboardCharts({...start,enrollments:[]});assert.equal(empty.lessons.total,0);assert.ok(empty.courseCounts.every(r=>r.value===0));
});
test('actual LMS entry renders charts and updates after local enrollment without a live browser',()=>{
 class Element{
  constructor(id){this.id=id;this.children=[];this.events={};this.style={};this.value='';this.textContent='';}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  addEventListener(name,handler){this.events[name]=handler;}
  setAttribute(){}focus(){}
  querySelector(){return new Element();}
  emit(name){this.events[name]?.({target:this,preventDefault(){}});}
 }
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
 const elements=new Map([...source.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element(m[1])]));
 const doc={getElementById:id=>elements.get(id),createElement:()=>new Element(),body:new Element('body')};
 const old=Object.fromEntries(['document','window','localStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const put=(key,value)=>Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
 put('document',doc);put('window',{LMS:model,confirm:()=>true});put('localStorage',{getItem:()=>null,setItem(){}});
 const findText=(el)=>[el.textContent,...el.children.flatMap(findText)];
 try{
  require('./app.js');
  const charts=elements.get('learning-insights');
  assert.equal(charts.children.length,3);assert.ok(findText(charts.children[0]).includes('Enrollment journey'));
  const before=findText(charts.children[2]).find(v=>typeof v==='string'&&v.includes('assigned lessons'));
  elements.get('new-learner').value='l1';elements.get('new-course').value='c2';elements.get('enroll-form').emit('submit');
  const after=findText(charts.children[2]).find(v=>typeof v==='string'&&v.includes('assigned lessons'));
  assert.notEqual(before,after);
 }finally{for(const [key,descriptor] of Object.entries(old)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
});

test('public workspace login rejects invalid credentials, opens, persists and signs out',()=>{
 const {readFileSync}=require('node:fs'),{runInNewContext}=require('node:vm'),path=require('node:path');
 const assert=require('node:assert/strict'), html=readFileSync(path.join(__dirname,'index.html'),'utf8');
 const nodes=new Map(), mem=new Map(), events=[];
 class Node{constructor(){this.events={};this.value='';this.textContent='';}addEventListener(k,f){this.events[k]=f;}focus(){}reset(){}}
 for(const m of html.matchAll(/id="([^"]+)"/g))nodes.set(m[1],new Node());
 const el=id=>nodes.get(id),doc={body:{dataset:{access:'locked'}},getElementById:el};
 const ctx={document:doc,sessionStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},window:{dispatchEvent:e=>events.push(e.type),scrollTo(){}},Event:class{constructor(type){this.type=type}}};
 runInNewContext(readFileSync(path.join(__dirname,'access.js'),'utf8'),ctx);
 el('access-email').value='wrong@example.com';el('access-password').value='invalid';el('access-form').events.submit({preventDefault(){}});assert.equal(doc.body.dataset.access,'locked');assert.ok(el('access-message').textContent);
 el('access-email').value='admin@coursenest.com';el('access-password').value='Admin#3696';el('access-form').events.submit({preventDefault(){}});assert.equal(doc.body.dataset.access,'locked');el('access-fill').events.click();assert.equal(el('access-email').value,'admin@coursenest.com');el('access-email').value=el('access-email').value.toUpperCase();el('access-form').events.submit({preventDefault(){}});assert.equal(doc.body.dataset.access,'open');assert.equal(mem.size,1);assert.equal(el('access-password').value,'');assert.equal(events.at(-1),'workspace:open');
 el('access-logout').events.click();assert.equal(doc.body.dataset.access,'locked');assert.equal(mem.size,0);assert.equal(events.at(-1),'workspace:close');
 assert.match(html,/id="location"/);assert.match(html,/id="access-workspace"/);assert.match(html,/Public sample workspace/);
});

const {add,remove,validDate}=require('./appointments.js');
test('appointment plan is local, validates date and blocks overlap',()=>{
 const a={type:'Mentoring',date:'2026-12-29',time:'09:00'}, b={type:'Study support',date:'2026-12-29',time:'11:00'};
 const rows=add(add([],b,'2026-12-27'),a,'2026-12-27');
 assert.deepEqual(rows,[a,b]);assert.throws(()=>add(rows,{...a,type:'Course planning'},'2026-12-27'),/already/);
 assert.throws(()=>add(rows,{...a,date:'2026-12-26'},'2026-12-27'),/valid date/);
 assert.throws(()=>add(rows,{...a,date:'2026-02-30'},'2026-12-27'),/valid date/);
 assert.equal(validDate('2028-02-29'),true);assert.equal(validDate('2027-02-29'),false);
 assert.deepEqual(remove(rows,a.date,a.time),[b]);
});


test('sample login fills without submitting and confirms only validated workspace opening',()=>{
 const {readFileSync}=require('node:fs'),{runInNewContext}=require('node:vm'),path=require('node:path');
 const html=readFileSync(path.join(__dirname,'index.html'),'utf8'),nodes=new Map(), mem=new Map(),signals=[];
 class Element{constructor(){this.events={};this.value='';this.type='password';this.hidden=true;this.textContent='';}addEventListener(k,f){this.events[k]=f}focus(){}reset(){}setAttribute(k,v){this[k]=v}}
 for(const m of html.matchAll(/id="([^"]+)"/g))nodes.set(m[1],new Element());
 const el=id=>nodes.get(id),doc={body:{dataset:{access:'locked'}},getElementById:el};
 runInNewContext(readFileSync(path.join(__dirname,'access.js'),'utf8'),{document:doc,sessionStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},window:{dispatchEvent(){},scrollTo(){}},Event:class{},PortfolioMotion:{feedback:(node,kind)=>signals.push(kind),reset(){}}});
 assert.match(html,/Open sample workspace →/);
 assert.match(html,/<div class="motion-account"><strong>Shared sample account<\/strong><code>admin@coursenest\.com<\/code><code>Admin#9999<\/code><button type="button" class="access-fill" id="access-fill">Fill account details<\/button><\/div>/);
 el('access-password-toggle').events.click();assert.equal(el('access-password').type,'text');assert.equal(el('access-password-toggle')['aria-label'],'Hide password');
 el('access-fill').events.click();assert.equal(doc.body.dataset.access,'locked');assert.equal(el('access-email').value,'admin@coursenest.com');assert.equal(el('access-password').value,'Admin#9999');assert.equal(el('access-password').type,'password');
 el('access-password').value='invalid';el('access-form').events.submit({preventDefault(){}});assert.equal(doc.body.dataset.access,'locked');assert.equal(signals.at(-1),'error');assert.equal(el('access-success').hidden,true);
 el('access-fill').events.click();el('access-form').events.submit({preventDefault(){}});assert.equal(doc.body.dataset.access,'open');assert.equal(signals.at(-1),'success');assert.equal(el('access-success').textContent,'Sample workspace opened');assert.equal(el('access-password').value,'');
 el('access-logout').events.click();assert.equal(doc.body.dataset.access,'locked');assert.equal(el('access-success').hidden,true);assert.equal(el('access-password').type,'password');assert.equal(mem.size,0);
});

const reportApi=require('./report-kit.js');

test('filtered reports preserve inclusive ranges, status and undated records',()=>{
 const {filterRows}=reportApi;
 const rows=[{start:'2027-01-01',end:'2027-01-02',status:'Open',cells:[1]},{start:'2027-01-03',end:'2027-01-03',status:'Closed',cells:[2]}];
 assert.equal(filterRows(rows,'2027-01-02','2027-01-02').length,1);
 assert.equal(filterRows(rows,'2027-01-03','2027-01-03','Closed').length,1);
 assert.equal(filterRows(rows,'2027-01-04','2027-01-05').length,0);
 assert.throws(()=>filterRows(rows,'2027-02-30',''));
 assert.throws(()=>filterRows(rows,'2027-01-03','2027-01-02'));
 assert.equal(filterRows([{status:'Open',cells:[3]}],'2027-01-01','2027-01-01','Open',false).length,1);
 assert.equal(rows.length,2);
});
test('filtered CSV escapes formula strings, quotes, and integer INR paise',()=>{
 const {toCSV,cash,inr,sum}=reportApi;
 const rows=[{cells:['=cmd()','a,"b"',cash(12500,100)]},{cells:[' \t@formula','sample',cash(2500,100)]}];
 const csv=toCSV(['label','detail','net_inr_paise'],rows);
 assert.ok(csv.includes("\"'=cmd()\""));
 assert.ok(csv.includes('"a,""b"""'));
 assert.ok(csv.includes('"12500"'));
 assert.ok(csv.includes("\"' \t@formula\""));
 assert.equal(sum(rows,2),15000);
 assert.equal(inr(15000,100),'₹150.00');
});
