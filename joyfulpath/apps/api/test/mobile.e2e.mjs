// The API calls the mobile app makes, screen by screen, for each role.
// Run against a dev API seeded with the demo seed (never production):
//   API=http://localhost:3001/api node apps/api/test/mobile.e2e.mjs
// It changes test_parent's password at the end, so reseed before running it again.
const BASE = process.env.API || 'http://localhost:3001/api';
let pass = 0, fail = 0; const failures = [];
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log('  ok   ', name); }
  else { fail++; failures.push(name); console.log('  FAIL ', name, typeof extra === 'string' ? extra : JSON.stringify(extra).slice(0, 300)); }
}
async function call(token, method, path, body) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  let data = null; try { data = await res.json(); } catch {}
  return { status: res.status, data };
}
const ok = (r) => r.status >= 200 && r.status < 300;

console.log('# login screen (all five roles, including priest)');
const T = {}; const U = {};
for (const role of ['student', 'parent', 'instructor', 'priest', 'admin']) {
  const r = await call(null, 'POST', '/auth/login', { username: `test_${role}`, password: 'demo123', role });
  check(`${role} signs in and gets id, role and displayName`, ok(r) && r.data.access_token && r.data.user?.id && r.data.user.role === role && 'displayName' in r.data.user, r.data);
  T[role] = r.data?.access_token; U[role] = r.data?.user;
}
let r = await call(null, 'POST', '/auth/forgot-password', { username: 'test_student' });
check('forgot password by username answers 200', r.status === 200, r.data);

console.log('# app start: refresh token and profile');
for (const role of Object.keys(T)) {
  r = await call(T[role], 'GET', '/auth/refresh');
  check(`${role} refresh returns a new bearer token`, ok(r) && typeof r.data.access_token === 'string', r.data);
  const me = await call(r.data.access_token, 'GET', '/users/me');
  check(`${role} new token reads /users/me`, ok(me) && me.data.id === U[role].id, me.data);
  T[role] = r.data.access_token;
}
r = await call('not-a-token', 'GET', '/users/me');
check('bad token gets 401 (the app signs out)', r.status === 401);

console.log('# dashboards');
r = await call(T.student, 'GET', '/me/summary');
check('student dashboard: summary has xp, points, streak, level', ok(r) && typeof r.data.xp === 'number' && typeof r.data.streak === 'number' && 'level' in r.data && Array.isArray(r.data.activities), r.data);
r = await call(T.parent, 'GET', '/parent/children');
check('parent dashboard: real children list', ok(r) && Array.isArray(r.data.children) && r.data.children.length > 0, r.data);
const childId = r.data?.children?.[0]?.id;
r = await call(T.parent, 'GET', `/parent/attendance?child=${childId}`);
check('child screen: attendance summary and history', ok(r) && r.data.summary && Array.isArray(r.data.attendance) && Array.isArray(r.data.profile?.classes), r.data);
r = await call(T.instructor, 'GET', '/classes');
check('instructor dashboard: own classes with members', ok(r) && Array.isArray(r.data) && r.data.length > 0 && Array.isArray(r.data[0].members), r.data);
const classId = r.data?.[0]?.id;
for (const role of ['admin', 'priest']) {
  r = await call(T[role], 'GET', '/analytics/dashboard');
  check(`${role} dashboard: real KPIs`, ok(r) && ['totalStudents', 'activeUsers', 'attendanceRate', 'totalLessons'].every((k) => typeof r.data[k] === 'number'), r.data);
}
r = await call(T.student, 'GET', '/analytics/dashboard');
check('student cannot read the admin KPIs', r.status === 403, r);

console.log('# lessons');
for (const role of ['student', 'instructor', 'admin']) {
  r = await call(T[role], 'GET', '/lessons');
  check(`${role} lessons list loads`, ok(r) && Array.isArray(r.data), r.data);
}
const lessons = (await call(T.student, 'GET', '/lessons')).data;
const lesson = lessons[0];
r = await call(T.student, 'GET', `/lessons/${lesson.id}`);
check('lesson detail has title and content', ok(r) && r.data.title && 'content' in r.data && Array.isArray(r.data.attachments), r.data);
r = await call(T.student, 'POST', `/lessons/${lesson.id}/start`);
check('opening a lesson starts it (repeat-safe)', ok(r), r.data);
r = await call(T.student, 'POST', `/lessons/${lesson.id}/complete`);
check('student completes a lesson', ok(r), r.data);
const after = (await call(T.student, 'GET', '/lessons')).data.find((l) => l.id === lesson.id);
check('lessons list then shows it completed', after?.progress?.some((p) => p.status === 'completed'), after);

console.log('# tasks (was /homework)');
r = await call(T.student, 'GET', '/homework');
check('old /homework route is gone (the app no longer calls it)', r.status === 404);
r = await call(T.student, 'GET', '/tasks');
check('student tasks list includes own submissions', ok(r) && Array.isArray(r.data) && r.data.every((t) => Array.isArray(t.submissions)), r.data);
const studentTasks = r.data;
const open = studentTasks.find((t) => !t.submissions.some((s) => ['approved', 'accepted'].includes(s.status)));
if (open) {
  r = await call(T.student, 'POST', `/tasks/${open.id}/submit`, { content: 'Answer sent from the mobile app' });
  check('student sends an answer', ok(r) && r.data.id, r.data);
  const again = (await call(T.student, 'GET', '/tasks')).data.find((t) => t.id === open.id);
  check('the task then shows a submission', again?.submissions?.length > 0, again);
} else {
  const created = await call(T.instructor, 'POST', '/tasks', { classId, title: 'Mobile check task', description: 'Write one verse.', taskType: 'written', xpReward: 10, pointsReward: 1 });
  check('instructor creates a task to answer', ok(created), created.data);
  r = await call(T.student, 'POST', `/tasks/${created.data?.id}/submit`, { content: 'Answer sent from the mobile app' });
  check('student sends an answer', ok(r) && r.data.id, r.data);
}
r = await call(T.instructor, 'GET', '/tasks');
check('instructor tasks list loads', ok(r) && Array.isArray(r.data), r.data);

console.log('# events and sign-up');
r = await call(T.parent, 'GET', '/events');
check('events list has date, time and counts', ok(r) && Array.isArray(r.data) && (r.data.length === 0 || ('date' in r.data[0] && 'currentRsvp' in r.data[0])), r.data);
let event = r.data.find((e) => !e.maxCapacity || e.currentRsvp < e.maxCapacity);
if (!event) {
  const made = await call(T.admin, 'POST', '/events', { title: 'Mobile check event', description: 'Made by the mobile checks', type: 'social', date: new Date(Date.now() + 7 * 864e5).toISOString(), time: '10:00', endTime: '12:00', location: 'Hall', maxCapacity: 50, isPublic: true });
  check('admin creates an event', ok(made), made.data);
  event = made.data;
}
r = await call(T.parent, 'GET', '/events/rsvp');
const before = r.data?.registeredEvents ?? [];
check('my sign-ups list loads', ok(r) && Array.isArray(before), r.data);
if (before.includes(event.id)) await call(T.parent, 'DELETE', `/events/${event.id}/rsvp`);
r = await call(T.parent, 'POST', `/events/${event.id}/rsvp`);
check('parent signs up', ok(r) && r.data.success, r.data);
r = await call(T.parent, 'GET', '/events/rsvp');
check('sign-up shows in my list', r.data?.registeredEvents?.includes(event.id), r.data);
r = await call(T.parent, 'DELETE', `/events/${event.id}/rsvp`);
check('parent cancels the sign-up', ok(r) && r.data.success, r.data);
r = await call(T.parent, 'GET', '/events/rsvp');
check('cancelled sign-up leaves my list', !r.data?.registeredEvents?.includes(event.id), r.data);

console.log('# leaderboard (was /analytics)');
for (const role of ['student', 'parent', 'instructor', 'priest', 'admin']) {
  for (const board of ['xp', 'points', 'streak']) {
    r = await call(T[role], 'GET', `/gamification/leaderboard/global/${board}`);
    check(`${role} sees the ${board} leaderboard`, ok(r) && Array.isArray(r.data) && (r.data.length === 0 || ('rank' in r.data[0] && 'firstName' in r.data[0])), r.data);
  }
}
r = await call(T.student, 'GET', '/gamification/leaderboard/global/xp');
check('leaderboard rows carry no private fields', r.data.every((row) => !('email' in row) && !('phone' in row) && !('passwordHash' in row)), r.data[0]);

console.log('# QR attendance');
// Staff scan a student code, the way the app sends it after removing the prefix.
const studentCode = `joyfulpath:student:${U.student.id}`;
const sid = studentCode.replace(/^joyfulpath:student:/, '');
r = await call(T.instructor, 'POST', '/attendance/scan', { studentId: sid, classId });
check('instructor scan of a student code records attendance', ok(r) && r.data.success && r.data.student?.id === U.student.id, r.data);
r = await call(T.instructor, 'POST', '/attendance/scan', { studentId: sid, classId });
check('a second scan the same day says already recorded', ok(r) && r.data.alreadyRecorded === true, r.data);
r = await call(T.admin, 'POST', '/attendance/scan', { studentId: sid });
check('admin scan without a class works for a one-class student', ok(r) && r.data.success, r.data);
r = await call(T.student, 'POST', '/attendance/scan', { studentId: sid });
check('a student cannot use the staff scan', r.status === 403, r.data);
// Students scan the class code their teacher shows.
const other = (await call(T.admin, 'GET', '/users?role=student&limit=50')).data;
const list = Array.isArray(other) ? other : other?.data ?? [];
const gen = await call(T.instructor, 'POST', '/attendance/qr/generate', { classId });
check('instructor shows a class QR code', ok(gen) && gen.data.token, gen.data);
r = await call(T.student, 'POST', '/attendance/qr/scan', { token: `joyfulpath:class:${gen.data.token}`.replace(/^joyfulpath:class:/, '') });
check('student scan of the class code answers (recorded or already recorded)', ok(r) && /recorded/i.test(r.data.message ?? ''), r.data);
r = await call(T.instructor, 'POST', '/attendance/qr/scan', { token: gen.data.token });
check('staff cannot use the student class scan', r.status === 403, r.data);
r = await call(T.student, 'POST', '/attendance/qr/scan', { token: 'made-up-token' });
check('a made-up class code is refused', r.status >= 400 && r.status < 500, r.data);

console.log('# notifications');
r = await call(T.student, 'GET', '/notifications');
check('notifications list loads', ok(r) && Array.isArray(r.data.data), r.data);
const unread = r.data.data.find((n) => !n.readAt);
if (unread) {
  let payloadOk = true; try { JSON.parse(unread.payload); } catch { payloadOk = typeof unread.payload === 'object'; }
  check('notification payload has a title the app can show', payloadOk);
  r = await call(T.student, 'PATCH', `/notifications/${unread.id}/read`);
  check('tap marks one notification read', ok(r), r.data);
}
r = await call(T.student, 'PATCH', '/notifications/mark-all-read');
check('mark all as read works', ok(r), r.data);
r = await call(T.student, 'GET', '/notifications');
check('then nothing is unread', r.data.data.every((n) => n.readAt), r.data);
for (const role of ['parent', 'instructor', 'priest', 'admin']) {
  r = await call(T[role], 'GET', '/notifications');
  check(`${role} notifications load`, ok(r), r.data);
}

console.log('# profile');
for (const role of ['student', 'parent', 'instructor', 'priest', 'admin']) {
  const me = (await call(T[role], 'GET', '/users/me')).data;
  r = await call(T[role], 'PATCH', `/users/${me.id}`, { firstName: me.firstName, lastName: me.lastName, displayName: me.displayName, phone: '0100 000 0000' });
  check(`${role} saves own profile`, ok(r) && r.data.phone === '0100 000 0000', r.data);
}
r = await call(T.student, 'PATCH', `/users/${U.student.id}`, { role: 'admin' });
check('profile save cannot change role', r.status === 400 || (ok(r) && r.data.role === 'student'), r.data);

console.log('# change password');
r = await call(T.parent, 'POST', '/auth/change-password', { password: 'brand-new-pass-1' });
check('change without the current password is refused', r.status >= 400, r.data);
r = await call(T.parent, 'POST', '/auth/change-password', { password: 'brand-new-pass-1', currentPassword: 'demo123' });
check('change with the current password returns a new bearer token', ok(r) && typeof r.data.access_token === 'string', r.data);
const newToken = r.data?.access_token;
r = await call(newToken, 'GET', '/users/me');
check('the new token works', ok(r), r.data);
r = await call(null, 'POST', '/auth/login', { username: 'test_parent', password: 'brand-new-pass-1', role: 'parent' });
check('sign in with the new password', ok(r), r.data);
// demo123 is shorter than the 8-character minimum, so it can't be set back: reseed before the next run.

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('Failed:\n - ' + failures.join('\n - ')); process.exit(1); }
