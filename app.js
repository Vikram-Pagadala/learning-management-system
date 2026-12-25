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
    btn.addEventListener('click',()=>{selected=key(e);renderLessons();$('selected-enrollment').focus();});
  });
}
function render(){renderMetrics();renderLessons();renderRegistry();}
$('enroll-form').addEventListener('submit',e=>{
  e.preventDefault();
  const learnerId=$('new-learner').value,courseId=$('new-course').value;
  try { const next=lms.enroll(state,learnerId,courseId);selected=learnerId+':'+courseId;update(next,'Learner enrolled successfully.'); }
  catch(err){notice(err.message,true);}
});
$('selected-enrollment').addEventListener('change',e=>{selected=e.target.value;renderLessons();$('selected-enrollment').focus();});
$('filter').addEventListener('input',renderRegistry);
$('reset').addEventListener('click',()=>{if(window.confirm('Reset all local demo progress and enrollments?')){selected='';$('filter').value='';update(lms.seed(),'Demo reset to sample data.');}});
renderStaticLists();
render();
