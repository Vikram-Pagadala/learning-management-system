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
  const clone = value => JSON.parse(JSON.stringify(value));
  const seed = () => ({version: 1, enrollments: [
    {learnerId: 'l1', courseId: 'c1', completed: [0, 1]},
    {learnerId: 'l2', courseId: 'c2', completed: [0, 1, 2, 3]},
    {learnerId: 'l3', courseId: 'c4', completed: [0]},
    {learnerId: 'l4', courseId: 'c3', completed: []}
  ]});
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
    return clone(state);
  }
  function restore(serialized) {
    if (!serialized) return seed();
    try { return validate(JSON.parse(serialized)); }
    catch (_) { return seed(); }
  }
  function enroll(state, learnerId, courseId) {
    validateIds(learnerId, courseId);
    if (lookup(state, learnerId, courseId)) throw new Error('Learner is already enrolled in this course.');
    const next = clone(state);
    next.enrollments.push({learnerId, courseId, completed: []});
    return next;
  }
  function setLesson(state, learnerId, courseId, lessonIndex, complete) {
    validateIds(learnerId, courseId);
    if (!Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= findCourse(courseId).lessons.length || typeof complete !== 'boolean')
      throw new Error('Invalid lesson update.');
    const next = clone(state);
    const e = lookup(next, learnerId, courseId);
    if (!e) throw new Error('Enroll this learner before updating lessons.');
    const completed = new Set(e.completed);
    if (complete) completed.add(lessonIndex); else completed.delete(lessonIndex);
    e.completed = [...completed].sort((a, b) => a - b);
    return next;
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
  return {learners: clone(learners), courses: clone(courses), seed, validate, restore, lookup, enroll, setLesson, progress, dashboard};
});
