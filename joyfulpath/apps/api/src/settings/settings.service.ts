import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AppSettings {
  /** While on, only admins and priests can sign in. */
  maintenanceMode: boolean;
  /** Whether students and parents may create their own accounts. */
  allowRegistrations: boolean;
  /** Multiplies XP from every activity (1 = normal). */
  xpMultiplier: number;
}

const DEFAULTS: AppSettings = {
  maintenanceMode: false,
  allowRegistrations: true,
  xpMultiplier: 1,
};

@Injectable()
export class SettingsService {
  private cache: { value: AppSettings; at: number } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<AppSettings> {
    if (this.cache && Date.now() - this.cache.at < 30_000)
      return this.cache.value;
    const rows = await this.prisma.appSetting.findMany();
    const value: any = { ...DEFAULTS };
    for (const r of rows) {
      if (r.key in DEFAULTS) {
        try {
          value[r.key] = JSON.parse(r.value);
        } catch {
          /* keep default */
        }
      }
    }
    this.cache = { value, at: Date.now() };
    return value;
  }

  async update(patch: Partial<AppSettings>): Promise<AppSettings> {
    const clean: Partial<AppSettings> = {};
    if (patch.maintenanceMode !== undefined)
      clean.maintenanceMode = !!patch.maintenanceMode;
    if (patch.allowRegistrations !== undefined)
      clean.allowRegistrations = !!patch.allowRegistrations;
    if (patch.xpMultiplier !== undefined) {
      const m = Number(patch.xpMultiplier);
      if (!Number.isFinite(m) || m < 0.5 || m > 5) {
        throw new BadRequestException('xpMultiplier must be between 0.5 and 5');
      }
      clean.xpMultiplier = Math.round(m * 10) / 10;
    }
    for (const [key, v] of Object.entries(clean)) {
      await this.prisma.appSetting.upsert({
        where: { key },
        update: { value: JSON.stringify(v) },
        create: { key, value: JSON.stringify(v) },
      });
    }
    this.cache = null;
    return this.get();
  }
}
