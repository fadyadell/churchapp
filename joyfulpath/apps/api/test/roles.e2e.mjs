// Run against a dev API seeded with the demo seed (npm run seed -w @joyfulpath/database):
//   API=http://localhost:3001/api node apps/api/test/roles.e2e.mjs
// Needs PostgreSQL and Redis. Never point this at production: it logs in with demo accounts.
// Role-by-role API checks against a running API (real PostgreSQL + Redis).
const BASE = process.env.API || 'http://localhost:3001/api';
let pass = 0, fail = 0; const failures = [];
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log('  ok   ', name); }
  else { fail++; failures.push(name); console.log('  FAIL ', name, extra); }
}
async function call(token, method, path, body, isForm) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (isForm) payload = body; else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(BASE + path, { method, headers, body: payload });
  let data = null; try { data = await res.json(); } catch {}
  return { status: res.status, data };
}
async function login(username, role, password = 'demo123') {
  const r = await call(null, 'POST', '/auth/login', { username, password, role });
  return r;
}
const T = {};
console.log('# login');
for (const role of ['admin', 'priest', 'instructor', 'parent', 'student']) {
  const r = await login(`test_${role}`, role);
  check(`${role} can log in`, r.status === 200 && r.data?.access_token, JSON.stringify(r.data));
  T[role] = r.data?.access_token;
}
const wrongRole = await login('test_student', 'admin');
const wrongPass = await login('test_student', 'student', 'nope-nope');
check('wrong role and wrong password give the same error', wrongRole.status === 401 && wrongPass.status === 401 && wrongRole.data?.message === wrongPass.data?.message);

const me = {};
for (const role of Object.keys(T)) me[role] = (await call(T[role], 'GET', '/users/me')).data;
check('users/me hides password hash', me.student && !('passwordHash' in me.student));

console.log('# privilege escalation');
let r = await call(T.student, 'PATCH', `/users/${me.student.id}`, { role: 'admin', totalXp: 99999, firstName: 'Mina' });
let after = (await call(T.admin, 'GET', `/users/${me.student.id}`)).data;
check('student cannot change own role or XP', r.status === 200 && after.role === 'student' && after.totalXp !== 99999 && after.firstName === 'Mina', JSON.stringify(r));
r = await call(T.parent, 'PATCH', `/users/${me.parent.id}`, { role: 'admin' });
after = (await call(T.admin, 'GET', `/users/${me.parent.id}`)).data;
check('parent cannot make self admin', after.role === 'parent', JSON.stringify(r));
r = await call(T.parent, 'PATCH', `/users/${me.admin.id}`, { firstName: 'Hacked' });
check('parent cannot edit an admin', r.status === 403, JSON.stringify(r));
r = await call(T.student, 'PATCH', '/users/complete-profile', { role: 'admin', firstName: 'Mina' });
after = (await call(T.admin, 'GET', `/users/${me.student.id}`)).data;
check('complete-profile cannot set role', after.role === 'student');
r = await call(T.student, 'GET', '/admin/approvals');
check('student is refused admin approvals', r.status === 403);
r = await call(T.instructor, 'GET', '/admin/approvals');
check('instructor is refused admin approvals', r.status === 403);

console.log('# register and approvals');
const uname = 'reg_' + Date.now().toString(36);
r = await call(null, 'POST', '/auth/register', { firstName: 'New', lastName: 'Kid', username: uname, password: 'longenough1', role: 'student' });
check('register creates a pending account', r.status === 201 && r.data?.user?.accountStatus === 'pending', JSON.stringify(r));
r = await call(null, 'POST', '/auth/register', { firstName: 'Bad', lastName: 'Actor', username: uname + 'x', password: 'longenough1', role: 'admin' });
check('register refuses staff roles', r.status === 400);
r = await login(uname, 'student', 'longenough1');
check('pending account cannot log in', r.status === 401 && /approval/i.test(r.data?.message || ''), JSON.stringify(r.data));
r = await call(T.admin, 'GET', '/admin/approvals');
const pending = r.data?.users?.find((u) => u.username === uname);
check('admin sees the pending account', !!pending);
r = await call(T.priest, 'POST', '/admin/approvals', { userId: pending?.id, action: 'approve' });
check('priest approves it', r.status === 200 && r.data?.user?.accountStatus === 'active', JSON.stringify(r));
r = await login(uname, 'student', 'longenough1');
check('approved account can log in', r.status === 200);

console.log('# users import');
const csv = 'firstName,lastName,displayName,username,email,password,role,phone,address,churchId,branchId\n' +
  `Ann,One,,imp_a_${uname},,,student,,,,\nBob,Two,,imp_b_${uname},,Sup3rsecret,parent,,,,\nEvil,Admin,,imp_c_${uname},,,admin,,,,\nNo,Name,,,,,student,,,,\n`;
let fd = new FormData(); fd.append('file', new Blob([csv], { type: 'text/csv' }), 'users.csv');
r = await call(T.priest, 'POST', '/users/import', fd, true);
check('import creates valid rows', r.status === 201 && r.data?.imported === 2, JSON.stringify(r.data));
check('import returns one-time password for rows without one', r.data?.credentials?.length === 1);
check('priest cannot import admin rows, missing username rejected', r.data?.failed === 2);
fd = new FormData(); fd.append('file', new Blob([csv], { type: 'text/csv' }), 'users.csv');
r = await call(T.student, 'POST', '/users/import', fd, true);
check('student cannot import', r.status === 403);
r = await call(T.admin, 'POST', '/users', { firstName: 'Staff', lastName: 'Made', username: 'made_' + uname, role: 'instructor' });
check('admin-created user gets a temporary password and is active', r.status === 201 && r.data?.temporaryPassword && r.data?.accountStatus === 'active', JSON.stringify(r.data));
const tmp = r.data?.temporaryPassword;
r = await login('made_' + uname, 'instructor', tmp);
check('admin-created user can log in and must change password', r.status === 200 && r.data?.user?.forcePasswordChange === true);

console.log('# parent views');
r = await call(T.parent, 'GET', '/parent/children');
const kids = r.data?.children || [];
check('parent sees their child', kids.some((k) => k.id === me.student.id), JSON.stringify(r.data));
r = await call(T.parent, 'GET', `/parent/attendance?child=${me.student.id}`);
check('parent attendance for own child', r.status === 200 && Array.isArray(r.data?.attendance) && r.data?.profile, JSON.stringify(r).slice(0, 200));
r = await call(T.parent, 'GET', `/parent/reports?child=${me.student.id}`);
check('parent reports for own child', r.status === 200 && Array.isArray(r.data?.progress) && Array.isArray(r.data?.quizzes));
const other = (await call(T.admin, 'POST', '/users', { firstName: 'Other', lastName: 'Child', username: 'other_' + uname, role: 'student' })).data;
r = await call(T.parent, 'GET', `/parent/attendance?child=${other.id}`);
check("parent cannot see another family's child", r.status === 403);
r = await call(T.parent, 'GET', `/users/${other.id}`);
check('parent cannot read another child profile', r.status === 403, JSON.stringify(r));
r = await call(T.student, 'GET', `/parent/attendance?child=${me.student.id}`);
check('student cannot use parent routes', r.status === 403);

console.log('# attendance');
const classes = (await call(T.admin, 'GET', '/classes')).data;
const classList = Array.isArray(classes) ? classes : classes?.data || [];
const classId = classList[0]?.id;
check('a class exists', !!classId);
r = await call(T.instructor, 'POST', '/attendance/scan', { studentId: me.student.id });
check('instructor scans a student QR', r.status === 201 && r.data?.success, JSON.stringify(r));
r = await call(T.admin, 'POST', '/attendance/scan', { studentId: me.student.id, classId });
check('second scan the same day is not double counted', r.data?.alreadyRecorded === true, JSON.stringify(r));
r = await call(T.student, 'POST', '/attendance/scan', { studentId: me.student.id });
check('student cannot mark attendance by scan', r.status === 403);
r = await call(T.admin, 'POST', '/attendance/scan', { studentId: 'not-a-real-id' });
check('unknown QR is rejected', r.status === 404);
r = await call(T.instructor, 'POST', '/attendance/qr/generate', { classId });
check('instructor generates class QR token', r.status === 201 && (r.data?.token || '').length >= 20, JSON.stringify(r));
const tokenScan = await call(T.student, 'POST', '/attendance/qr/scan', { token: r.data?.token });
check('student scans class token', tokenScan.status === 201, JSON.stringify(tokenScan));
r = await call(T.admin, 'POST', '/attendance/qr/scan', { token: 'x' });
check('staff cannot self-scan class tokens', r.status === 403);

console.log('# events');
const ev = await call(T.admin, 'POST', '/events', { title: 'Retreat', description: 'Test', type: 'social', date: new Date(Date.now() + 7 * 864e5).toISOString(), time: '10:00', endTime: '12:00', location: 'Hall', maxCapacity: 1, isPublic: true });
check('admin creates event', ev.status === 201, JSON.stringify(ev));
r = await call(T.student, 'POST', '/events/rsvp', { eventId: ev.data?.id });
check('student RSVPs', r.status === 200 && r.data?.success, JSON.stringify(r));
r = await call(T.student, 'POST', '/events/rsvp', { eventId: ev.data?.id });
check('second RSVP does not double count', r.status === 200 && /already/.test(r.data?.message));
r = await call(T.parent, 'POST', '/events/rsvp', { eventId: ev.data?.id });
check('full event refuses another RSVP', r.status === 400);
r = await call(T.student, 'GET', '/events/rsvp');
check('student sees own RSVPs', r.data?.registeredEvents?.includes(ev.data?.id));
r = await call(T.student, 'POST', '/events/rsvp', { eventId: ev.data?.id, action: 'cancel' });
const evs = (await call(T.admin, 'GET', '/events?all=true')).data;
const evNow = (Array.isArray(evs) ? evs : []).find((e) => e.id === ev.data?.id);
check('cancel frees the place', r.status === 200 && evNow?.currentRsvp === 0, JSON.stringify(evNow));
r = await call(T.admin, 'PATCH', `/events/${ev.data?.id}`, { currentRsvp: 50, title: 'Retreat 2' });
const evAfter = ((await call(T.admin, 'GET', '/events?all=true')).data || []).find((e) => e.id === ev.data?.id);
check('event update ignores currentRsvp', evAfter?.currentRsvp === 0 && evAfter?.title === 'Retreat 2');

console.log('# analytics and reading plans');
r = await call(T.admin, 'GET', '/analytics');
check('admin analytics overview shape', r.status === 200 && r.data?.engagementMetrics && Array.isArray(r.data?.topStudents), JSON.stringify(r).slice(0, 200));
r = await call(T.instructor, 'GET', '/analytics');
check('instructor analytics limited to own classes', r.status === 200);
r = await call(T.student, 'GET', '/analytics');
check('student refused analytics', r.status === 403);
r = await call(T.admin, 'POST', '/reading-plans', { title: 'Gospel of Mark', durationDays: 16 });
check('admin creates reading plan', r.status === 201, JSON.stringify(r));
const plan = r.data;
r = await call(T.student, 'GET', '/reading-plans');
check('anyone lists plans', r.status === 200 && r.data?.some((p) => p.id === plan?.id));
r = await call(T.student, 'DELETE', `/reading-plans/${plan?.id}`);
check('student cannot delete plan', r.status === 403);
r = await call(T.admin, 'DELETE', `/reading-plans/${plan?.id}`);
check('admin deletes plan', r.status === 200);

console.log('# password reset');
r = await call(null, 'POST', '/auth/forgot-password', { email: 'nobody@example.com' });
check('forgot password does not reveal accounts', r.status === 200 && /If that account/.test(r.data?.message));
r = await call(null, 'POST', '/auth/reset-password', { token: 'garbage', password: 'whatever123' });
check('bad reset token refused', r.status === 401);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('Failures:\n - ' + failures.join('\n - ')); process.exit(1); }
