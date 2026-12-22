import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ReviewTaskDto {
  /** 'approved' is accepted as another word for 'accepted'. */
  @IsIn(['accepted', 'approved', 'rejected', 'revise'])
  status: string;

  @IsOptional()
  @IsString()
  feedback?: string;

  /** Defaults to the task's own XP reward. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  xpAwarded?: number;

  /** Defaults to the task's own points reward. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  pointsAwarded?: number;
}
