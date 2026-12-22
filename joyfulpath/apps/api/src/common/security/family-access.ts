import type { PrismaClient } from '@joyfulpath/database';

type Db = Pick<PrismaClient, 'user' | 'family'>;

/**
 * Ids of the children a parent may see. A parent is linked to a family either as its
 * father/mother, or through their own familyId. A null familyId never matches anything.
 */
export async function getChildIdsForParent(
  db: Db,
  parentId: string,
): Promise<string[]> {
  const parent = await db.user.findUnique({
    where: { id: parentId },
    select: { familyId: true },
  });
  const families = await db.family.findMany({
    where: {
      OR: [
        { fatherId: parentId },
        { motherId: parentId },
        ...(parent?.familyId ? [{ id: parent.familyId }] : []),
      ],
    },
    select: { id: true },
  });
  if (families.length === 0) return [];
  const children = await db.user.findMany({
    where: {
      familyId: { in: families.map((f) => f.id) },
      role: 'student',
      deletedAt: null,
    },
    select: { id: true },
  });
  return children.map((c) => c.id);
}
