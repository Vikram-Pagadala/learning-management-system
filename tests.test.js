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
