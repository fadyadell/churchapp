import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';

export class UpdateProgressDto {
  /** Day number in the plan to mark (1-based). */
  @IsOptional()
  @IsInt()
  day?: number;

  /** false to un-mark the day. Defaults to true. */
  @IsOptional()
  @IsBoolean()
  read?: boolean;

  /** Legacy fields from older clients; the server now keeps progress itself. */
  @IsOptional()
  @IsString()
  progress?: string;

  @IsOptional()
  @IsBoolean()
  completedToday?: boolean;
}
