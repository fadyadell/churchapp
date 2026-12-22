// Reference data every JoyfulPath database needs (levels, starter challenges and badges).
// Safe to run many times: existing rows are left as they are.

const LEVELS = [
  { levelNumber: 1, title: 'Beginner', titleAr: 'مبتدئ', minXp: 0, maxXp: 999 },
  { levelNumber: 2, title: 'Explorer', titleAr: 'مستكشف', minXp: 1000, maxXp: 2999 },
  { levelNumber: 3, title: 'Scholar', titleAr: 'عالم', minXp: 3000, maxXp: 5999 },
  { levelNumber: 4, title: 'Master', titleAr: 'متقن', minXp: 6000, maxXp: 9999 },
];

// rules.metric: lessons_completed | quizzes_passed | attendance | tasks_submitted | games_played | prayers | reading_days | xp
const CHALLENGES = [
  { title: 'Daily reading', scope: 'daily', rules: { metric: 'reading_days', target: 1, titleAr: 'قراءة اليوم', description: "Read today's passage in your reading plan.", descriptionAr: 'اقرأ قراءة اليوم في خطة القراءة.' }, rewards: { xp: 10, points: 2 } },
  { title: 'Play a Bible game', scope: 'daily', rules: { metric: 'games_played', target: 1, titleAr: 'العب لعبة كتابية', description: 'Finish any game in the games hub.', descriptionAr: 'أكمل أي لعبة في قسم الألعاب.' }, rewards: { xp: 10, points: 2 } },
  { title: 'Lesson learner', scope: 'weekly', rules: { metric: 'lessons_completed', target: 2, titleAr: 'متعلم الدروس', description: 'Complete 2 lessons this week.', descriptionAr: 'أكمل درسين هذا الأسبوع.' }, rewards: { xp: 40, points: 10 } },
  { title: 'Quiz champion', scope: 'weekly', rules: { metric: 'quizzes_passed', target: 2, titleAr: 'بطل الاختبارات', description: 'Pass 2 quizzes this week.', descriptionAr: 'انجح في اختبارين هذا الأسبوع.' }, rewards: { xp: 40, points: 10 } },
  { title: 'Faithful attendance', scope: 'weekly', rules: { metric: 'attendance', target: 1, titleAr: 'المواظبة على الحضور', description: 'Attend your class this week.', descriptionAr: 'احضر فصلك هذا الأسبوع.' }, rewards: { xp: 30, points: 5 } },
];

const BADGES = [
  { name: 'First Steps', nameAr: 'الخطوة الأولى', description: 'Earn your first 100 XP.', descriptionAr: 'اجمع أول ١٠٠ نقطة خبرة.', category: 'progress', criteriaType: 'xp', criteriaValue: 100, rarity: 'common' },
  { name: 'Lesson Lover', nameAr: 'محب الدروس', description: 'Complete 5 lessons.', descriptionAr: 'أكمل ٥ دروس.', category: 'learning', criteriaType: 'lessons_completed', criteriaValue: 5, rarity: 'common' },
  { name: 'Quiz Whiz', nameAr: 'نابغة الاختبارات', description: 'Pass 5 quizzes.', descriptionAr: 'انجح في ٥ اختبارات.', category: 'learning', criteriaType: 'quizzes_passed', criteriaValue: 5, rarity: 'rare' },
  { name: 'Faithful', nameAr: 'أمين', description: 'Attend 10 classes.', descriptionAr: 'احضر ١٠ فصول.', category: 'attendance', criteriaType: 'attendance', criteriaValue: 10, rarity: 'rare' },
  { name: 'On Fire', nameAr: 'مشتعل', description: 'Keep a 7-day streak.', descriptionAr: 'حافظ على سلسلة ٧ أيام.', category: 'streak', criteriaType: 'streak', criteriaValue: 7, rarity: 'epic' },
  { name: 'Scholar', nameAr: 'عالم', description: 'Reach 3000 XP.', descriptionAr: 'اجمع ٣٠٠٠ نقطة خبرة.', category: 'progress', criteriaType: 'xp', criteriaValue: 3000, rarity: 'legendary' },
];

async function seedReferenceData(prisma) {
  for (const lvl of LEVELS) {
    await prisma.level.upsert({ where: { levelNumber: lvl.levelNumber }, update: {}, create: lvl });
  }
  if ((await prisma.challenge.count()) === 0) {
    for (const c of CHALLENGES) {
      await prisma.challenge.create({
        data: { title: c.title, scope: c.scope, rules: JSON.stringify(c.rules), rewards: JSON.stringify(c.rewards) },
      });
    }
  }
  if ((await prisma.badge.count()) === 0) {
    // iconUrl is required by the schema; the web app picks an icon by category.
    for (const b of BADGES) await prisma.badge.create({ data: { iconUrl: '', ...b } });
  }
}

module.exports = { seedReferenceData };
