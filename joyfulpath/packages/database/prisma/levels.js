// Level reference data the app needs in every environment (not demo data).
const LEVELS = [
  { levelNumber: 1, title: 'Beginner', titleAr: 'مبتدئ', minXp: 0, maxXp: 999 },
  { levelNumber: 2, title: 'Explorer', titleAr: 'مستكشف', minXp: 1000, maxXp: 2999 },
  { levelNumber: 3, title: 'Scholar', titleAr: 'عالم', minXp: 3000, maxXp: 5999 },
  { levelNumber: 4, title: 'Master', titleAr: 'متقن', minXp: 6000, maxXp: 9999 },
];

/** Creates any missing levels (existing ones are left as they are). */
async function seedLevels(prisma) {
  for (const lvl of LEVELS) {
    await prisma.level.upsert({ where: { levelNumber: lvl.levelNumber }, update: {}, create: lvl });
  }
}

/** Gives every user the level their XP has reached, for users seeded with XP. */
async function syncUserLevels(prisma) {
  const levels = await prisma.level.findMany({ orderBy: { minXp: 'desc' } });
  const users = await prisma.user.findMany({ select: { id: true, totalXp: true, currentLevelId: true } });
  for (const u of users) {
    const level = levels.find((l) => u.totalXp >= l.minXp);
    if (level && level.id !== u.currentLevelId) {
      await prisma.user.update({ where: { id: u.id }, data: { currentLevelId: level.id } });
    }
  }
}

module.exports = { LEVELS, seedLevels, syncUserLevels };
