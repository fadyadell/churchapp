import { IsString, IsNotEmpty, IsOptional, IsIn } from 'class-validator';

export class QrGenerateDto {
  @IsString()
  @IsNotEmpty()
  classId: string;
}

export class QrScanDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}

export class StaffScanDto {
  @IsString()
  @IsNotEmpty()
  studentId: string;

  @IsOptional()
  @IsString()
  classId?: string;

  @IsOptional()
  @IsIn(['present', 'late'])
  status?: string;
}
