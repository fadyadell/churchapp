import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, User } from '@joyfulpath/database';
import * as bcrypt from 'bcryptjs';
import * as xlsx from 'xlsx';
import { getChildIdsForParent } from '../common/security/family-access';
import {
  assertStrongEnough,
  generateTempPassword,
} from '../common/security/passwords';

export const ROLES = [
  'admin',
  'priest',
  'instructor',
  'parent',
  'student',
] as const;

/** Fields anyone may change on their own profile (and parents on their children's). */
const PROFILE_FIELDS = [
  'firstName',
  'lastName',
  'displayName',
  'email',
  'phone',
  'address',
  'school',
  'schoolYear',
  'gender',
  'dateOfBirth',
  'locale',
  'avatarUrl',
] as const;
/** Extra fields only admins and priests may change. */
const ADMIN_FIELDS = [
  'username',
  'role',
  'isActive',
  'accountStatus',
  'churchId',
  'branchId',
  'familyId',
  'forcePasswordChange',
] as const;

function pick(data: any, fields: readonly string[]) {
  const out: any = {};
  for (const f of fields) if (data && data[f] !== undefined) out[f] = data[f];
  if (out.dateOfBirth) out.dateOfBirth = new Date(out.dateOfBirth);
  if (out.email === '') out.email = null;
  return out;
}

function strip<T>(user: T): T {
  if (user) {
    delete (user as any).passwordHash;
    delete (user as any).pinHash;
  }
  return user;
}

/** Class ids an instructor teaches: classes they created or are a member of as instructor. */
export async function instructorClassIds(
  prisma: PrismaService,
  userId: string,
) {
  const classes = await prisma.class.findMany({
    where: {
      OR: [
        { createdBy: userId },
        { members: { some: { userId, role: 'instructor' } } },
      ],
    },
    select: { id: true },
  });
  return classes.map((c) => c.id);
}

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  /** Staff-created account. Returns the one-time password when none was given, so it can be handed out. */
  async create(body: any): Promise<any> {
    const data: any = pick(body, [...PROFILE_FIELDS, ...ADMIN_FIELDS]);
    if (!data.username || !data.firstName || !data.lastName) {
      throw new BadRequestException(
        'username, firstName and lastName are required',
      );
    }
    data.role = data.role || 'student';
    if (!ROLES.includes(data.role))
      throw new BadRequestException('Unknown role');
    const generated = body.password ? undefined : generateTempPassword();
    const password = body.password || generated;
    assertStrongEnough(password);
    data.passwordHash = await bcrypt.hash(password, 10);
    data.displayName = data.displayName || `${data.firstName} ${data.lastName}`;
    data.accountStatus = data.accountStatus || 'active';
    data.forcePasswordChange = data.forcePasswordChange ?? true;
    try {
      const user = strip(await this.prisma.user.create({ data }));
      return generated ? { ...user, temporaryPassword: generated } : user;
    } catch (e: any) {
      if (e?.code === 'P2002')
        throw new ConflictException('Username or email already exists');
      throw e;
    }
  }

  async findAll(currentUser: any, query: any) {
    const {
      name,
      username,
      phone,
      school,
      address,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortDesc = 'true',
    } = query;
    const where: Prisma.UserWhereInput = {};

    // Advanced search filters
    if (name) {
      where.OR = [
        { firstName: { contains: name } },
        { lastName: { contains: name } },
        { displayName: { contains: name } },
      ];
    }
    if (username) where.username = { contains: username };
    if (phone) where.phone = { contains: phone };
    if (school) where.school = { contains: school };
    if (address) where.address = { contains: address };

    // Role-based visibility
    if (currentUser.role === 'student') {
      where.id = currentUser.userId;
    } else if (currentUser.role === 'parent') {
      const childIds = await getChildIdsForParent(
        this.prisma,
        currentUser.userId,
      );
      where.id = { in: [currentUser.userId, ...childIds] };
    } else if (currentUser.role === 'instructor') {
      const classIds = await instructorClassIds(
        this.prisma,
        currentUser.userId,
      );
      where.classMembers = {
        some: { classId: { in: classIds } },
      };
    }

    if (query.role && ROLES.includes(query.role)) where.role = query.role;
    if (query.accountStatus) where.accountStatus = String(query.accountStatus);
    const take = Math.min(Math.max(Number(limit) || 10, 1), 500);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;
    const sortable = [
      'createdAt',
      'firstName',
      'lastName',
      'displayName',
      'username',
      'totalXp',
      'totalPoints',
      'role',
    ];
    const orderBy = {
      [sortable.includes(sortBy) ? sortBy : 'createdAt']:
        sortDesc === 'true' ? 'desc' : 'asc',
    };

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({ where, skip, take, orderBy }),
      this.prisma.user.count({ where }),
    ]);

    const sanitizedData = data.map((u) => {
      const { passwordHash, pinHash, ...rest } = u as any;
      return rest;
    });

    return { data: sanitizedData, total, page: Number(page), limit: take };
  }

  /**
   * Bulk-create accounts from a CSV or .xlsx file whose columns match GET /users/template.
   * Rows without a password get a one-time password, returned once in `credentials`.
   */
  async importUsers(buffer: Buffer, currentUser: any) {
    const workbook = xlsx.read(buffer, {
      type: 'buffer',
      raw: false,
      dense: true,
    });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) throw new BadRequestException('The file has no rows');
    const rows: any[] = xlsx.utils.sheet_to_json(sheet, {
      defval: '',
      raw: false,
    });
    if (rows.length === 0)
      throw new BadRequestException('The file has no rows');
    if (rows.length > 1000)
      throw new BadRequestException('Import at most 1000 rows at a time');

    const credentials: {
      row: number;
      username: string;
      temporaryPassword: string;
    }[] = [];
    const errors: { row: number; username?: string; message: string }[] = [];
    let imported = 0;
    for (let i = 0; i < rows.length; i++) {
      const raw = rows[i];
      const row: any = {};
      for (const [k, v] of Object.entries(raw))
        row[String(k).trim()] = typeof v === 'string' ? v.trim() : v;
      const rowNumber = i + 2; // header is row 1
      try {
        const role = (row.role || 'student').toLowerCase();
        if (!ROLES.includes(role))
          throw new Error(`Unknown role "${row.role}"`);
        if (role === 'admin' && currentUser?.role !== 'admin') {
          throw new Error('Only an admin can import admin accounts');
        }
        if (!row.username) throw new Error('username is required');
        if (!row.firstName || !row.lastName)
          throw new Error('firstName and lastName are required');
        const created = await this.create({
          firstName: row.firstName,
          lastName: row.lastName,
          displayName: row.displayName || undefined,
          username: row.username,
          email: row.email || undefined,
          password: row.password || undefined,
          role,
          churchId: row.churchId || undefined,
          branchId: row.branchId || undefined,
          address: row.address || undefined,
          phone: row.phone || row.parentPhone || undefined,
        });
        imported++;
        if (created.temporaryPassword) {
          credentials.push({
            row: rowNumber,
            username: row.username,
            temporaryPassword: created.temporaryPassword,
          });
        }
      } catch (e: any) {
        errors.push({
          row: rowNumber,
          username: row.username,
          message: e?.response?.message || e?.message || String(e),
        });
      }
    }
    return { imported, failed: errors.length, errors, credentials };
  }

  async completeProfile(id: string, data: any): Promise<User> {
    const processedData: any = {
      ...pick(data, PROFILE_FIELDS),
      isProfileComplete: true,
    };
    const user = await this.prisma.user.update({
      where: { id },
      data: processedData,
    });
    delete (user as any).passwordHash;
    delete (user as any).pinHash;
    return user;
  }

  async getSiblings(id: string, currentUser?: any): Promise<User[]> {
    if (currentUser) {
      await this.verifyUserAccess(id, currentUser);
    }
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || !user.familyId) return [];

    const siblings = await this.prisma.user.findMany({
      where: {
        familyId: user.familyId,
        id: { not: id },
        role: 'student',
      },
    });

    return siblings.map((u) => {
      const { passwordHash, pinHash, ...rest } = u as any;
      return rest;
    }) as any;
  }

  async findOne(id: string, currentUser?: any): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || !currentUser) return user;

    await this.verifyUserAccess(id, currentUser, user);

    delete (user as any).passwordHash;
    delete (user as any).pinHash;
    return user;
  }

  async findMe(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    delete (user as any).passwordHash;
    delete (user as any).pinHash;
    return user;
  }

  private async verifyUserAccess(
    id: string,
    currentUser: any,
    userObj?: User | null,
  ) {
    if (['admin', 'priest'].includes(currentUser.role)) return;
    if (currentUser.userId === id) return;

    const user =
      userObj || (await this.prisma.user.findUnique({ where: { id } }));
    if (!user) throw new NotFoundException('User not found');

    if (currentUser.role === 'parent') {
      const childIds = await getChildIdsForParent(
        this.prisma,
        currentUser.userId,
      );
      if (childIds.includes(id)) return;
      throw new ForbiddenException("Cannot access another family's data");
    }

    if (currentUser.role === 'instructor') {
      const classIds = await instructorClassIds(
        this.prisma,
        currentUser.userId,
      );
      const isMember = await this.prisma.classMember.findFirst({
        where: { userId: id, classId: { in: classIds } },
      });
      if (isMember) return;
      throw new ForbiddenException(
        'Cannot access a student outside your assigned classes',
      );
    }

    throw new ForbiddenException();
  }

  /** The full row, password hash included. Only for checking a password. */
  async findByIdWithHash(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByUsernameOrEmail(identifier: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { email: identifier }],
      },
    });
  }

  async update(id: string, body: any, currentUser?: any): Promise<User> {
    let data: any;
    if (!currentUser || ['admin', 'priest'].includes(currentUser.role)) {
      data = pick(body, [...PROFILE_FIELDS, ...ADMIN_FIELDS]);
      if (data.role && !ROLES.includes(data.role))
        throw new BadRequestException('Unknown role');
      if (body?.password) {
        assertStrongEnough(body.password);
        data.passwordHash = await bcrypt.hash(body.password, 10);
        data.forcePasswordChange = true;
      }
    } else if (currentUser.role === 'instructor') {
      if (currentUser.userId !== id) {
        throw new ForbiddenException('Instructors cannot modify other users');
      }
      data = pick(body, PROFILE_FIELDS);
    } else if (currentUser.role === 'parent') {
      if (currentUser.userId !== id) {
        const childIds = await getChildIdsForParent(
          this.prisma,
          currentUser.userId,
        );
        if (!childIds.includes(id)) {
          throw new ForbiddenException("Cannot modify another family's data");
        }
      }
      data = pick(body, PROFILE_FIELDS);
    } else {
      if (currentUser.userId !== id) {
        throw new ForbiddenException('You can only modify your own profile');
      }
      data = pick(body, PROFILE_FIELDS);
    }
    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Nothing to update');
    }
    try {
      return strip(await this.prisma.user.update({ where: { id }, data }));
    } catch (e: any) {
      if (e?.code === 'P2025') throw new NotFoundException('User not found');
      if (e?.code === 'P2002')
        throw new ConflictException('Username or email already exists');
      throw e;
    }
  }

  async resetPassword(id: string, newPass: string): Promise<User> {
    assertStrongEnough(newPass);
    const passwordHash = await bcrypt.hash(newPass, 10);
    const user = await this.prisma.user.update({
      where: { id },
      data: { passwordHash, forcePasswordChange: true },
    });
    delete (user as any).passwordHash;
    delete (user as any).pinHash;
    return user;
  }

  async changePassword(id: string, newPass: string): Promise<User> {
    const passwordHash = await bcrypt.hash(newPass, 10);
    const user = await this.prisma.user.update({
      where: { id },
      data: { passwordHash, forcePasswordChange: false },
    });
    delete (user as any).passwordHash;
    delete (user as any).pinHash;
    return user;
  }

  async remove(id: string, currentUser?: any): Promise<User> {
    if (currentUser && !['admin', 'priest'].includes(currentUser.role)) {
      throw new ForbiddenException('Only admin/priest can remove users');
    }
    // Soft delete
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        isActive: false,
        accountStatus: 'archived',
        deletedAt: new Date(),
      },
    });
    delete (user as any).passwordHash;
    delete (user as any).pinHash;
    return user;
  }
}
