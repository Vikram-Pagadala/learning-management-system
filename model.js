/* Pure domain logic, shared by the browser and Node tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LMS = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const learners = [
    {id: 'l1', name: 'Alex Rivera', track: 'Data fundamentals'},
    {id: 'l2', name: 'Jordan Lee', track: 'Software foundations'},
    {id: 'l3', name: 'Sam Taylor', track: 'Analytics'},
    {id: 'l4', name: 'Morgan Reed', track: 'Data fundamentals'}
  ];
  const courses = [
    {id: 'c1', title: 'SQL Essentials', category: 'DATA', level: 'Beginner', description: 'Build confidence querying relational data.', lessons: ['Tables and SELECT', 'Filtering and sorting', 'Joins', 'Aggregations']},
    {id: 'c2', title: 'Python for Data', category: 'PROGRAMMING', level: 'Beginner', description: 'Turn structured data into useful insights.', lessons: ['Data structures', 'Reading CSV files', 'Transformations', 'Writing outputs']},
    {id: 'c3', title: 'Data Pipeline Design', category: 'ENGINEERING', level: 'Intermediate', description: 'Design maintainable ingestion workflows.', lessons: ['Batch and streaming', 'Incremental loads', 'Data quality', 'Monitoring']},
    {id: 'c4', title: 'Responsible Analytics', category: 'ANALYTICS', level: 'Beginner', description: 'Develop sound habits for trustworthy analysis.', lessons: ['Measurement', 'Data privacy', 'Communicating results']}
  ];
  const quizzes = {
    c1:[{question:'Which SQL clause filters rows before grouping?',options:['WHERE','ORDER BY','HAVING'],answer:0},{question:'Which join keeps every row from the left table?',options:['INNER JOIN','LEFT JOIN','CROSS JOIN'],answer:1},{question:'Which function counts rows in a result?',options:['SUM','MAX','COUNT'],answer:2}],
    c2:[{question:'Which built-in type maps keys to values?',options:['list','dict','tuple'],answer:1},{question:'Which module reads CSV files without dependencies?',options:['csv','json','datetime'],answer:0},{question:'Which mode overwrites an existing output file?',options:['r','a','w'],answer:2}],
    c3:[{question:'What does an incremental load typically read?',options:['Every historical record each run','Only new or changed records','Only metadata'],answer:1},{question:'What makes a pipeline safe to retry?',options:['Idempotent operations','Duplicating every row','Ignoring errors'],answer:0},{question:'When should a watermark be advanced?',options:['Before reading data','After every source scan','After successful validated storage'],answer:2}],
    c4:[{question:'Which practice reduces unnecessary collection of personal data?',options:['Collect everything','Data minimization','Never delete data'],answer:1},{question:'What should accompany a reported metric?',options:['Definition and context','Unrelated statistics','No information'],answer:0},{question:'How should uncertainty be handled?',options:['Hide it','Always round up','State limitations'],answer:2}]
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  const seed = () => ({version: 1, enrollments: [
    {learnerId: 'l1', courseId: 'c1', completed: [0, 1]},
    {learnerId: 'l2', courseId: 'c2', completed: [0, 1, 2, 3]},
    {learnerId: 'l3', courseId: 'c4', completed: [0]},
    {learnerId: 'l4', courseId: 'c3', completed: []}
  ], history:[], attempts:[], plans:[]});
  const findCourse = id => courses.find(c => c.id === id);
  const findLearner = id => learners.find(l => l.id === id);
  const lookup = (state, learnerId, courseId) => state.enrollments.find(e => e.learnerId === learnerId && e.courseId === courseId);
  const validateIds = (learnerId, courseId) => {
    if (!findLearner(learnerId) || !findCourse(courseId)) throw new Error('Select a valid learner and course.');
  };
  function validate(state) {
    if (!state || state.version !== 1 || !Array.isArray(state.enrollments)) throw new Error('Invalid stored demo state.');
    const seen = new Set();
    for (const e of state.enrollments) {
      if (!e || typeof e !== 'object') throw new Error('Invalid enrollment.');
      validateIds(e.learnerId, e.courseId);
      const key = e.learnerId + ':' + e.courseId;
      if (seen.has(key)) throw new Error('Duplicate enrollment.');
      seen.add(key);
      if (!Array.isArray(e.completed) || new Set(e.completed).size !== e.completed.length ||
          e.completed.some(i => !Number.isInteger(i) || i < 0 || i >= findCourse(e.courseId).lessons.length))
        throw new Error('Invalid lesson completion.');
    }
    const history=state.history??[],attempts=state.attempts??[],plans=state.plans??[];
    if(!Array.isArray(history)||!Array.isArray(attempts)||!Array.isArray(plans))throw new Error('Invalid learning records.');
    const known=(r)=>r && seen.has(r.learnerId+':'+r.courseId);
    if(history.some(h=>!known(h)||!['Enrolled','Lesson completed','Lesson reopened','Course completed','Course reopened','Quiz submitted','Study plan set','Study session recorded'].includes(h.kind)||!isoTimestamp(h.at)||typeof h.detail!=='string'||h.detail.length>200)) throw new Error('Invalid learning history.');
    if(attempts.some(a=>!known(a)||!isoTimestamp(a.at)||!validAnswers(a.courseId,a.answers)||a.score!==score(a.courseId,a.answers)))throw new Error('Invalid quiz attempt.');
    const planned=new Set();
    for(const plan of plans){
      if(!known(plan)||!validDate(plan.next)||![7,14,30].includes(plan.interval)||planned.has(plan.learnerId+':'+plan.courseId))throw new Error('Invalid study plan.');
      planned.add(plan.learnerId+':'+plan.courseId);
    }
    return clone({...state,history,attempts,plans});
  }
  function restore(serialized) {
    if (!serialized) return seed();
    try { return validate(JSON.parse(serialized)); }
    catch (_) { return seed(); }
  }
  function isoTimestamp(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString()===s;}
  function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;}
  function event(state,learnerId,courseId,kind,detail,at=new Date().toISOString()){
    state.history??=[];state.history.push({learnerId,courseId,kind,detail,at});return state;
  }
  function enroll(state, learnerId, courseId) {
    validateIds(learnerId, courseId);
    if (lookup(state, learnerId, courseId)) throw new Error('Learner is already enrolled in this course.');
    const next = clone(state);
    next.enrollments.push({learnerId, courseId, completed: []});
    return event(next,learnerId,courseId,'Enrolled','New course enrollment');
  }
  function setLesson(state, learnerId, courseId, lessonIndex, complete) {
    validateIds(learnerId, courseId);
    if (!Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= findCourse(courseId).lessons.length || typeof complete !== 'boolean')
      throw new Error('Invalid lesson update.');
    const next = clone(state);
    const e = lookup(next, learnerId, courseId);
    if (!e) throw new Error('Enroll this learner before updating lessons.');
    const before=progress(e), already=e.completed.includes(lessonIndex);
    if(already===complete)return next;
    const completed = new Set(e.completed);
    if (complete) completed.add(lessonIndex); else completed.delete(lessonIndex);
    e.completed = [...completed].sort((a, b) => a - b);
    event(next,learnerId,courseId,complete?'Lesson completed':'Lesson reopened', findCourse(courseId).lessons[lessonIndex]);
    const after=progress(e);
    if(before!==100&&after===100)event(next,learnerId,courseId,'Course completed','All lessons completed');
    if(before===100&&after!==100)event(next,learnerId,courseId,'Course reopened','A lesson was reopened');
    return next;
  }
  const validAnswers=(courseId,answers)=>Array.isArray(answers)&&quizzes[courseId]&&answers.length===quizzes[courseId].length&&answers.every((x,i)=>Number.isInteger(x)&&x>=0&&x<quizzes[courseId][i].options.length);
  const score=(courseId,answers)=>answers.filter((x,i)=>x===quizzes[courseId][i].answer).length;
  function submitQuiz(state,learnerId,courseId,answers,at=new Date().toISOString()){
    validateIds(learnerId,courseId);
    if(!lookup(state,learnerId,courseId))throw new Error('Choose an active enrollment.');
    if(!validAnswers(courseId,answers)||!isoTimestamp(at))throw new Error('Answer every quiz question with a valid option.');
    const next=clone(state);next.attempts??=[];
    const result={learnerId,courseId,answers:[...answers],score:score(courseId,answers),at};
    next.attempts.push(result);
    return event(next,learnerId,courseId,'Quiz submitted',result.score+' of '+quizzes[courseId].length+' correct',at);
  }
  function setPlan(state,learnerId,courseId,nextDate,interval){
    if(!lookup(state,learnerId,courseId)||!validDate(nextDate)||![7,14,30].includes(interval))throw new Error('Choose an enrollment, valid date and supported interval.');
    const next=clone(state);next.plans??=[];const existing=next.plans.find(p=>p.learnerId===learnerId&&p.courseId===courseId);
    const plan={learnerId,courseId,next:nextDate,interval};
    if(existing)Object.assign(existing,plan);else next.plans.push(plan);
    return event(next,learnerId,courseId,'Study plan set','Every '+interval+' days starting '+nextDate);
  }
  function recordStudy(state,learnerId,courseId,day){
    const next=clone(state),plan=next.plans?.find(p=>p.learnerId===learnerId&&p.courseId===courseId);
    if(!plan||!validDate(day)||day<plan.next)throw new Error('No due study session for this enrollment.');
    const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+plan.interval);plan.next=d.toISOString().slice(0,10);
    return event(next,learnerId,courseId,'Study session recorded',day+'; next '+plan.next);
  }
  function progress(e) {
    return Math.round(100 * e.completed.length / findCourse(e.courseId).lessons.length);
  }
  function dashboard(state) {
    const total = state.enrollments.length;
    const completed = state.enrollments.filter(e => progress(e) === 100).length;
    return {learners: learners.length, courses: courses.length, enrolled: total, completed,
      completionRate: total ? Math.round(completed * 100 / total) : 0};
  }
  function csv(state,filter=''){
    const q=String(filter).trim().toLowerCase();
    const cell=v=>'"'+String(v).replace(/"/g,'""')+'"';
    const rows=state.enrollments.filter(e=>(findLearner(e.learnerId).name+' '+findCourse(e.courseId).title).toLowerCase().includes(q)).map(e=>{
      const attempts=(state.attempts??[]).filter(a=>a.learnerId===e.learnerId&&a.courseId===e.courseId);
      return [findLearner(e.learnerId).name,findCourse(e.courseId).title,e.completed.length,findCourse(e.courseId).lessons.length,progress(e),attempts.length,attempts.length?attempts.at(-1).score:'',attempts.length?quizzes[e.courseId].length:''];
    });
    return [['Learner','Course','Lessons done','Lessons total','Progress percent','Quiz attempts','Last score','Quiz total'],...rows].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
  }
  function dashboardCharts(state) {
    const progressGroups=[{label:'Not started',value:0},{label:'In progress',value:0},{label:'Completed',value:0}];
    let lessonsDone=0,lessonsTotal=0;
    for(const e of state.enrollments){const current=progress(e);progressGroups[current===100?2:current===0?0:1].value++;lessonsDone+=e.completed.length;lessonsTotal+=findCourse(e.courseId).lessons.length;}
    return {enrollmentGroups:progressGroups,courseCounts:courses.map(c=>({label:c.title,value:state.enrollments.filter(e=>e.courseId===c.id).length})),lessons:{done:lessonsDone,total:lessonsTotal,remaining:lessonsTotal-lessonsDone}};
  }
  return {dashboardCharts,quizzes:clone(quizzes), submitQuiz,setPlan,recordStudy,csv, learners: clone(learners), courses: clone(courses), seed, validate, restore, lookup, enroll, setLesson, progress, dashboard};
});
