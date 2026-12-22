// End-to-end checks through the Next.js web server (cookie sign-in, page protection, new pages' APIs).
// Run with the API and web app both running against a dev database seeded with the demo seed:
//   WEB=http://localhost:3000 node apps/api/test/web.e2e.mjs
const WEB = process.env.WEB || 'http://localhost:3000';
let pass = 0, fail = 0; const failures = [];
const check = (n, c, x = '') => { if (c) { pass++; console.log('  ok   ', n); } else { fail++; failures.push(n); console.log('  FAIL ', n, x); } };

async function login(username, role, password = 'demo123') {
  const res = await fetch(`${WEB}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password, role }) });
  const cookie = (res.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');
  return { status: res.status, cookie };
}
const api = async (cookie, method, path, body, form) => {
  const headers = { cookie };
  let payload;
  if (form) payload = body; else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(`${WEB}/api${path}`, { method, headers, body: payload });
  let data = null; try { data = await res.json(); } catch {}
  return { status: res.status, data };
};
const page = async (cookie, path) => {
  const res = await fetch(`${WEB}${path}`, { headers: { cookie }, redirect: 'manual' });
  return { status: res.status, location: res.headers.get('location') || '' };
};

const C = {};
for (const role of ['admin', 'priest', 'instructor', 'parent', 'student']) {
  const r = await login(`test_${role}`, role);
  check(`${role} signs in through the web app and gets a cookie`, r.status === 200 && r.cookie.includes('ACCESS_TOKEN='));
  C[role] = r.cookie;
}

console.log('# page protection');
const allowed = {
  admin: ['/admin/dashboard', '/priest/students', '/instructor/dashboard', '/parent/dashboard', '/student/dashboard'],
  priest: ['/priest/dashboard', '/priest/families', '/priest/reports', '/instructor/dashboard'],
  instructor: ['/instructor/dashboard', '/instructor/quizzes/new', '/students/x'],
  parent: ['/parent/dashboard', '/parent/grades', '/parent/rewards', '/parent/reading'],
  student: ['/student/dashboard', '/student/challenges', '/student/badges', '/student/journey'],
};
const blocked = {
  priest: ['/admin/dashboard'],
  instructor: ['/admin/users', '/priest/dashboard'],
  parent: ['/admin/dashboard', '/priest/students', '/instructor/dashboard', '/student/dashboard'],
  student: ['/admin/dashboard', '/priest/reports', '/instructor/quizzes/new', '/parent/grades', '/students/x'],
};
for (const [role, paths] of Object.entries(allowed)) for (const p of paths) {
  const r = await page(C[role], p);
  check(`${role} opens ${p}`, r.status === 200 || (r.status === 307 && /complete-profile|change-password/.test(r.location)), `${r.status} ${r.location}`);
}
for (const [role, paths] of Object.entries(blocked)) for (const p of paths) {
  const r = await page(C[role], p);
  check(`${role} is sent away from ${p}`, r.status === 307 && !r.location.endsWith(p), `${r.status} ${r.location}`);
}
for (const p of ['/priest/dashboard', '/instructor/dashboard', '/admin/dashboard']) {
  const r = await page('', p);
  check(`signed-out visitor sent to login from ${p}`, r.status === 307 && r.location.includes('/login'));
}
const forged = 'ACCESS_TOKEN=' + ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ sub: 'x', role: 'admin' })).toString('base64url'), 'bad'].join('.');
check('a forged admin token is not accepted', (await page(forged, '/admin/dashboard')).status === 307);

console.log('# student data comes from the server');
let r = await api(C.student, 'GET', '/users/me');
check('signed-in user readable via cookie (useUser)', r.status === 200 && r.data?.role === 'student');
r = await api(C.student, 'GET', '/me/summary');
check('student summary has level and challenges', r.status === 200 && r.data?.level?.number >= 1 && Array.isArray(r.data?.challenges) && r.data.challenges.length > 0, JSON.stringify(r.data).slice(0, 200));
const xpBefore = r.data?.xp;
r = await api(C.student, 'POST', '/games/complete', { gameType: 'verse_builder', score: 100 });
check('finishing a game gives XP', r.status === 201 && r.data?.xpAwarded > 0, JSON.stringify(r));
r = await api(C.student, 'POST', '/games/complete', { gameType: 'not_a_game' });
check('unknown game refused', r.status === 400);
for (let i = 0; i < 3; i++) r = await api(C.student, 'POST', '/games/complete', { gameType: 'verse_builder', score: 100 });
check('game rewards are capped per day', r.data?.xpAwarded === 0, JSON.stringify(r.data));
r = await api(C.student, 'GET', '/me/summary');
check('XP went up on the server', r.data?.xp > xpBefore);
const daily = r.data?.challenges?.find((c) => c.metric === 'games_played');
check('daily game challenge is complete', daily?.isCompleted === true, JSON.stringify(daily));
r = await api(C.student, 'POST', `/me/challenges/${daily?.id}/claim`);
check('claim the challenge reward', r.status === 200 && r.data?.success);
r = await api(C.student, 'POST', `/me/challenges/${daily?.id}/claim`);
check('claiming twice is refused', r.status === 400);
r = await api(C.student, 'GET', '/me/badges');
check('badges list loads', r.status === 200 && Array.isArray(r.data) && r.data.length >= 1);

console.log('# reading, verses and prayers');
const plan = (await api(C.admin, 'POST', '/reading-plans', { title: 'Mark', durationDays: 16, content: [{ day: 1, verse: 'Mark 1' }, { day: 2, verse: 'Mark 2' }] })).data;
r = await api(C.student, 'POST', `/reading-plans/${plan?.id}/progress`, { day: 1 });
check('student marks day 1 read', r.status === 201, JSON.stringify(r));
r = await api(C.student, 'GET', '/me/journey');
const p1 = r.data?.readingPlans?.find((p) => p.id === plan?.id);
check('journey shows the day as read', p1?.chapters?.find((c) => c.day === 1)?.read === true && p1.streak === 1, JSON.stringify(p1));
r = await api(C.student, 'POST', `/reading-plans/${plan?.id}/progress`, { day: 99 });
check('a day outside the plan is refused', r.status === 400);
r = await api(C.student, 'POST', '/me/verses', { reference: 'John 3:16', text: 'For God so loved the world' });
const verse = r.data;
r = await api(C.student, 'PATCH', `/me/verses/${verse?.id}`, { isMastered: true });
check('student adds and masters a verse', r.status === 200 && r.data?.isMemorized === true);
r = await api(C.parent, 'PATCH', `/me/verses/${verse?.id}`, { isMastered: false });
check("someone else can't change that verse", r.status === 404);
r = await api(C.student, 'POST', '/prayer-requests', { type: 'prayer', body: 'For my exams', isPrivate: false });
const prayer = r.data;
check('student posts a prayer', r.status === 201);
r = await api(C.parent, 'POST', `/prayer-requests/${prayer?.id}/amen`);
check('another user prays for it', r.data?.prayedCount === 1 && r.data?.isPrayedFor === true);
r = await api(C.student, 'PATCH', `/prayer-requests/${prayer?.id}`, { response: 'I answer myself' });
check('student cannot post a staff response', r.status === 403);
r = await api(C.priest, 'PATCH', `/prayer-requests/${prayer?.id}`, { response: 'Praying with you' });
r = await api(C.student, 'GET', '/prayer-requests');
const mine = r.data?.find((p) => p.id === prayer?.id);
check('student sees the priest response and amen count', mine?.response === 'Praying with you' && mine?.prayedCount === 1 && mine?.isMine === true);
r = await api(C.student, 'POST', '/prayer-requests', { type: 'prayer', body: 'secret', isPrivate: true });
const secret = r.data;
r = await api(C.parent, 'GET', '/prayer-requests');
check("other users don't see a private prayer", !r.data?.some((p) => p.id === secret?.id));

console.log('# parent, priest and admin pages');
const kids = (await api(C.parent, 'GET', '/parent/children')).data?.children || [];
check('parent children have level info', kids[0]?.level?.number >= 1);
for (const route of ['grades', 'rewards', 'reading']) {
  r = await api(C.parent, 'GET', `/parent/${route}?child=${kids[0]?.id}`);
  check(`parent ${route} page data`, r.status === 200 && r.data?.profile, JSON.stringify(r).slice(0, 160));
}
r = await api(C.priest, 'GET', '/families');
check('priest sees families with children', r.status === 200 && r.data?.some((f) => f.children.length > 0));
r = await api(C.parent, 'GET', '/families');
check('parent refused the families list', r.status === 403);
r = await api(C.priest, 'GET', '/analytics/insights');
check('priest reports data', r.status === 200 && r.data?.attendanceTrend?.length === 8);
r = await api(C.admin, 'GET', '/analytics');
check('progress dashboard data', r.status === 200 && r.data?.engagementMetrics);

console.log('# settings');
r = await api(C.admin, 'PATCH', '/admin/settings', { allowRegistrations: false });
check('admin turns registrations off', r.status === 200 && r.data?.allowRegistrations === false);
r = await api('', 'POST', '/auth/register', { firstName: 'A', lastName: 'B', username: 'closed_' + Date.now(), password: 'longenough1', role: 'student' });
check('registration refused while off', r.status === 403);
r = await api(C.admin, 'PATCH', '/admin/settings', { allowRegistrations: true, maintenanceMode: true });
check('maintenance on: student cannot sign in', (await login('test_student', 'student')).status === 401);
check('maintenance on: priest still can', (await login('test_priest', 'priest')).status === 200);
r = await api(C.admin, 'PATCH', '/admin/settings', { maintenanceMode: false, xpMultiplier: 99 });
check('silly XP multiplier refused', r.status === 400);
r = await api(C.student, 'PATCH', '/admin/settings', { maintenanceMode: true });
check('student cannot change settings', r.status === 403);

console.log('# quizzes and files');
const cls = (await api(C.instructor, 'GET', '/classes')).data;
const classId = (Array.isArray(cls) ? cls : cls?.data || [])[0]?.id;
r = await api(C.instructor, 'POST', '/quizzes', { classId, title: 'Mark quiz', passingScore: 50, xpReward: 30, pointsReward: 5 });
const quiz = r.data;
check('instructor creates a quiz without quizType', r.status === 201, JSON.stringify(r));
r = await api(C.instructor, 'POST', `/quizzes/${quiz?.id}/questions`, { questionType: 'MCQ', questionText: 'Who wrote Mark?', pointsValue: 10, answers: [{ answerText: 'Mark', isCorrect: true }, { answerText: 'Paul' }] });
check('instructor adds a question', r.status === 201 && r.data?.answers?.length === 2);
r = await api(C.student, 'POST', `/quizzes/${quiz?.id}`, {});
r = await api(C.student, 'DELETE', `/quizzes/${quiz?.id}`);
check('student cannot delete a quiz', r.status === 403);
r = await api(C.instructor, 'DELETE', `/quizzes/${quiz?.id}`);
check('instructor deletes the quiz', r.status === 200);
const fd = new FormData(); fd.append('file', new Blob(['%PDF-1.4 hello'], { type: 'application/pdf' }), 'notes.pdf');
r = await api(C.student, 'POST', '/files/upload', fd, true);
check('upload stores a file', r.status === 201 && r.data?.url?.startsWith('/api/files/'), JSON.stringify(r));
const got = await fetch(`${WEB}${r.data?.url}`, { headers: { cookie: C.parent } });
check('signed-in user downloads it', got.status === 200 && (await got.text()).startsWith('%PDF'));
check('signed-out visitor cannot', (await fetch(`${WEB}${r.data?.url}`)).status === 401);
const bad = new FormData(); bad.append('file', new Blob(['<script>'], { type: 'text/html' }), 'x.html');
check('HTML upload refused', (await api(C.student, 'POST', '/files/upload', bad, true)).status === 400);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('Failures:\n - ' + failures.join('\n - ')); process.exit(1); }
