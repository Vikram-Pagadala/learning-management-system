const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('./model.js');

test('seed metrics describe fictional enrollment records', () => {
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
