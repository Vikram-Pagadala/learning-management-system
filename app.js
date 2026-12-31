'use strict';
const $ = id => document.getElementById(id);
const lms = window.LMS;
const storageKey = 'learning-studio-demo-v1';
let serialized = null;
try { serialized = localStorage.getItem(storageKey); } catch (_) { /* optional persistence */ }
let state = lms.restore(serialized);
let selected = '';
const learner = id => lms.learners.find(l => l.id === id);
const course = id => lms.courses.find(c => c.id === id);
const key = e => e.learnerId + ':' + e.courseId;
const make = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
};
function notice(text, error = false) {
  $('status').textContent = text;
  $('status').className = 'status' + (error ? ' error' : '');
}
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); return true; }
  catch (_) { return false; }
}
function update(next, message) {
  state = next;
  const persisted = save();
  render();
  notice(message + (persisted ? '' : ' Changes are held in this tab only; storage is unavailable.'));
  globalThis.PortfolioMotion?.feedback($('status'),persisted?'success':'info');
}
function options(select, entries) {
  select.replaceChildren(...entries.map(([value, label]) => {
    const option = make('option', label); option.value = value; return option;
  }));
}
function renderMetrics() {
  const d = lms.dashboard(state);
  $('metrics').replaceChildren(...[['Learners',d.learners,'sample directory'],['Courses',d.courses,'course catalog'],['Enrollments',d.enrolled,'active records'],['Completion rate',d.completionRate+'%',d.completed+' fully completed']].map(([title,value,detail]) => {
    const box = make('article',null,'metric');
    box.append(make('span',title),make('strong',value),make('small',detail)); return box;
  }));
}
function renderInsights(){
 const value=lms.dashboardCharts(state);
 const bars=(rows,total)=>rows.map((row,index)=>{
  const item=make('div',null,'chart-row');item.append(make('span',row.label));
  const track=make('div',null,'chart-track'),fill=make('i',null,'tone-'+index);
  track.setAttribute('aria-hidden','true');fill.style.width=(total?row.value/total*100:0)+'%';track.append(fill);item.append(track,make('strong',row.value));return item;
 });
 const card=(title,subtitle,rows,total,empty)=>{
  const item=make('article',null,'insight-card');item.append(make('h3',title),make('p',subtitle));
  if(total)item.append(...bars(rows,total));else item.append(make('p',empty,'chart-empty'));return item;
 };
 const enrolled=state.enrollments.length,lessons=value.lessons;
 $('learning-insights').replaceChildren(
 card('Enrollment journey','All sample enrollments',value.enrollmentGroups,enrolled,'No enrollment records.'),
 card('Course enrollment mix','Enrollment counts per course',value.courseCounts,enrolled,'No enrollment records.'),
 card('Lesson completion',lessons.done+' of '+lessons.total+' assigned lessons completed',[{label:'Completed',value:lessons.done},{label:'Remaining',value:lessons.remaining}],lessons.total,'No assigned lessons.'));
}
function renderStaticLists() {
  options($('new-learner'),lms.learners.map(l => [l.id,l.name]));
  options($('new-course'),lms.courses.map(c => [c.id,c.title]));
  $('learners').replaceChildren(...lms.learners.map(l => {
    const li = make('li');li.append(make('strong',l.name),make('small',l.track));return li;
  }));
  $('courses').replaceChildren(...lms.courses.map(c => {
    const el=make('article',null,'course');el.append(make('span',c.category,'tag'),make('h3',c.title),make('p',c.description),make('footer',c.level+' · '+c.lessons.length+' lessons'));return el;
  }));
}
function renderLessons() {
  const select = $('selected-enrollment');
  options(select,state.enrollments.map(e => [key(e),learner(e.learnerId).name+' — '+course(e.courseId).title]));
  if (!state.enrollments.some(e => key(e) === selected)) selected = state.enrollments.length ? key(state.enrollments[0]) : '';
  select.value = selected; select.disabled = !selected;
  const detail = $('lesson-detail');detail.replaceChildren();
  const e=state.enrollments.find(e => key(e)===selected); if(!e){detail.append(make('p','No enrollments yet. Add one to begin.'));return;}
  const c=course(e.courseId);
  const block=make('div',null,'progress-block');const label=make('label',c.title+' · '+lms.progress(e)+'% complete');
  label.htmlFor='lesson-bar';
  const bar=make('progress');bar.id='lesson-bar';bar.max=100;bar.value=lms.progress(e);
  block.append(label,bar);detail.append(block);
  c.lessons.forEach((lesson,index) => {
    const label=make('label',undefined,'lesson'), input=make('input');input.type='checkbox';input.checked=e.completed.includes(index);
    input.id='lesson-'+index; label.append(input,make('span',lesson));detail.append(label);
    input.addEventListener('change',() => {
      update(lms.setLesson(state,e.learnerId,e.courseId,index,input.checked),'Lesson progress updated.');
      $('lesson-'+index)?.focus();
    });
  });
}
function renderRegistry() {
  const query=$('filter').value.trim().toLowerCase();
  const visible=state.enrollments.filter(e=> (learner(e.learnerId).name+' '+course(e.courseId).title).toLowerCase().includes(query));
  const registry=$('registry');registry.replaceChildren();
  if(!visible.length){const row=make('tr'),cell=make('td','No matching enrollments.');cell.colSpan=5;row.append(cell);registry.append(row);return;}
  visible.forEach(e=>{
    const val=lms.progress(e), row=make('tr'), status=make('td'), btn=make('button','Open','secondary');
    btn.type='button';btn.setAttribute('aria-label','Open '+learner(e.learnerId).name+' in '+course(e.courseId).title);
    status.append(make('span',val===100?'Completed':val?'In progress':'Not started','status-badge'+(val===100?' complete':'')));
    const action=make('td');action.append(btn);
    row.append(make('td',learner(e.learnerId).name),make('td',course(e.courseId).title),status,make('td',val+'%'),action);
    registry.append(row);
    btn.addEventListener('click',()=>{selected=key(e);renderLessons();renderQuiz();renderPlans();$('selected-enrollment').focus();});
  });
}
function active(){return state.enrollments.find(e=>key(e)===selected);}
function emptyRow(table,span,detail){const row=make('tr'),cell=make('td',detail);cell.colSpan=span;row.append(cell);table.append(row);}
function renderQuiz() {
  const e=active(), q=$('questions');q.replaceChildren();$('quiz-feedback').textContent='';
  const submit=$('quiz-form').querySelector('button[type=submit]');
  submit.disabled=!e;
  if(!e){q.append(make('p','Choose an enrollment first.'));return;}
  q.append(make('p',learner(e.learnerId).name+' · '+course(e.courseId).title,'active-context'));
  lms.quizzes[e.courseId].forEach((item,i)=>{
    const box=make('fieldset');box.append(make('legend',String(i+1)+'. '+item.question));
    item.options.forEach((answer,j)=>{const input=make('input'),label=make('label',null,'quiz-option');input.type='radio';input.name='q'+i;input.value=String(j);input.required=true;label.append(input,make('span',answer));box.append(label);});
    q.append(box);
  });
}
function renderPlans(){
  const e=active(),planList=$('plans'),submit=$('plan-form').querySelector('button[type=submit]');
  submit.disabled=!e;planList.replaceChildren();
  const current=(state.plans??[]).find(p=>e&&p.learnerId===e.learnerId&&p.courseId===e.courseId);
  $('study-date').value=current?.next||new Date().toISOString().slice(0,10);
  $('interval').value=String(current?.interval||7);
  const today=new Date().toISOString().slice(0,10);
  if(!state.plans?.length){planList.append(make('li','No study plans configured.'));return;}
  state.plans.forEach(p=>{
    const li=make('li'),title=learner(p.learnerId).name+' · '+course(p.courseId).title;
    li.append(make('strong',title),make('span','Next '+p.next+' · repeats every '+p.interval+' days'));
    if(p.next<=today){const b=make('button','Record due study session','secondary');b.type='button';b.addEventListener('click',()=>{try{update(lms.recordStudy(state,p.learnerId,p.courseId,today),'Study session recorded.');$('study-date').focus();}catch(err){notice(err.message,true);}});li.append(b);}
    else li.append(make('span','Not due yet'));
    planList.append(li);
  });
}
function renderReports(){
  const results=$('result-rows');results.replaceChildren();
  const attempts=[...(state.attempts??[])].reverse();
  if(!attempts.length)emptyRow(results,4,'No knowledge checks submitted yet.');
  attempts.forEach(a=>{const row=make('tr');row.append(make('td',learner(a.learnerId).name),make('td',course(a.courseId).title),make('td',a.score+'/'+lms.quizzes[a.courseId].length+' ('+Math.round(100*a.score/lms.quizzes[a.courseId].length)+'%)'),make('td',a.at));results.append(row);});
  const history=$('history');history.replaceChildren();const events=[...(state.history??[])].reverse();
  if(!events.length)emptyRow(history,4,'No new activity recorded yet.');
  events.forEach(h=>{const row=make('tr');row.append(make('td',h.at),make('td',learner(h.learnerId).name+' / '+course(h.courseId).title),make('td',h.kind),make('td',h.detail));history.append(row);});
}
function render(){renderMetrics();renderInsights();renderLessons();renderRegistry();renderQuiz();renderPlans();renderReports();globalThis.PortfolioReports?.refresh();}
$('enroll-form').addEventListener('submit',e=>{
  e.preventDefault();
  const learnerId=$('new-learner').value,courseId=$('new-course').value;
  try { const next=lms.enroll(state,learnerId,courseId);selected=learnerId+':'+courseId;update(next,'Learner enrolled successfully.'); }
  catch(err){notice(err.message,true);}
});
$('selected-enrollment').addEventListener('change',e=>{selected=e.target.value;renderLessons();renderQuiz();renderPlans();$('selected-enrollment').focus();});
$('filter').addEventListener('input',renderRegistry);
$('reset').addEventListener('click',()=>{if(window.confirm('Reset all local sample progress and enrollments?')){selected='';$('filter').value='';update(lms.seed(),'Sample records restored.');if(typeof window.dispatchEvent==='function')window.dispatchEvent(new Event('workspace:reset'));}});
$('quiz-form').addEventListener('submit',event=>{
  event.preventDefault();const e=active();if(!e){notice('Choose an enrollment first.',true);return;}
  const form=new FormData($('quiz-form')),answers=lms.quizzes[e.courseId].map((_,i)=>form.get('q'+i)!==null?Number(form.get('q'+i)):-1);
  try{const next=lms.submitQuiz(state,e.learnerId,e.courseId,answers);const attempt=next.attempts.at(-1);update(next,'Knowledge check scored: '+attempt.score+'/'+answers.length+'.');
     $('quiz-feedback').textContent='Score: '+attempt.score+'/'+answers.length+'. Review answers: '+lms.quizzes[e.courseId].map((q,i)=>(i+1)+'. '+q.options[q.answer]).join(' · ');
  }catch(err){notice(err.message,true);}
});
$('plan-form').addEventListener('submit',event=>{event.preventDefault();const e=active();if(!e){notice('Choose an enrollment first.',true);return;}try{update(lms.setPlan(state,e.learnerId,e.courseId,$('study-date').value,Number($('interval').value)),'Study plan saved.');}catch(err){notice(err.message,true);}});
$('export').addEventListener('click',()=>{const blob=new Blob([lms.csv(state,$('filter').value)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=make('a');a.href=url;a.download='coursenest-progress.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);notice('Filtered synthetic report exported.');});
renderStaticLists();
render();

function buildPortfolioReports(){
 const label=e=>lms.courses.find(c=>c.id===e.courseId)?.title||'Unknown course';
 return [
 {id:'enrollments',title:'Enrollment progress',dated:false,note:'Enrollment records do not store enrollment dates. Date filters are unavailable; use status to view current progress.',headers:['Learner ID','Course','Status','Lessons completed','Lessons assigned','Progress (%)'],rows:state.enrollments.map(e=>{const p=lms.progress(e),status=p===100?'Completed':p===0?'Not started':'In progress';return {status,cells:[e.learnerId,label(e),status,e.completed.length,lms.courses.find(c=>c.id===e.courseId).lessons.length,p]}}),totals:r=>[['Lessons completed',globalThis.PortfolioReports.sum(r,3)],['Lessons assigned',globalThis.PortfolioReports.sum(r,4)]]},
 {id:'activity',title:'Learning activity',dated:true,note:'Filters recorded UTC activity dates, inclusive. Existing local history only; no user names, quiz answers or free-form details are exported.',headers:['Timestamp (UTC)','Learner ID','Course','Activity'],rows:state.history.map(e=>({start:e.at.slice(0,10),end:e.at.slice(0,10),status:e.kind,cells:[e.at,e.learnerId,label(e),e.kind]}))},
 {id:'plans',title:'Study plans',dated:true,note:'Filters the next scheduled study date, inclusive. Plans represent future schedules, not actual attendance.',headers:['Next study date','Learner ID','Course','Interval (days)','Status'],rows:state.plans.map(e=>({start:e.next,end:e.next,status:'Scheduled',cells:[e.next,e.learnerId,label(e),e.interval,'Scheduled']}))}
 ];
}
window.addEventListener?.('load',()=>globalThis.PortfolioReports?.mount(document.getElementById('reports'),'CourseNest',buildPortfolioReports),{once:true});
