/**
 * Time windows for daily and weekly challenges. They use the server's local time, so set
 * TZ (for example TZ=Africa/Cairo) on the API server. WEEK_START is the first day of the
 * week, 0 = Sunday ... 6 = Saturday (default Saturday).
 */
export function periodFor(
  scope: string,
  now = new Date(),
  challenge?: { startAt: Date | null; endAt: Date | null },
): { start: Date; end: Date; key: string } {
  if (scope === 'daily') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start.getTime());
    end.setDate(end.getDate() + 1);
    return {
      start,
      end,
      key: `d${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()}`,
    };
  }
  if (scope === 'weekly') {
    const weekStart = Number(process.env.WEEK_START ?? 6);
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const back = (start.getDay() - weekStart + 7) % 7;
    start.setDate(start.getDate() - back);
    const end = new Date(start.getTime());
    end.setDate(end.getDate() + 7);
    return {
      start,
      end,
      key: `w${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()}`,
    };
  }
  // seasonal / one-off: the challenge's own dates
  const start = challenge?.startAt ?? new Date(0);
  const end = challenge?.endAt ?? new Date(8.64e15);
  return { start, end, key: 'season' };
}
