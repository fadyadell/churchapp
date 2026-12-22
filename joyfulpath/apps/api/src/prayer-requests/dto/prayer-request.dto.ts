import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  IsIn,
  MaxLength,
} from 'class-validator';

export class CreatePrayerRequestDto {
  @IsIn(['prayer', 'thanksgiving'])
  type: string;

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body: string;

  @IsBoolean()
  @IsOptional()
  isPrivate?: boolean;
}

export class UpdatePrayerRequestDto {
  @IsBoolean()
  @IsOptional()
  isAddressed?: boolean;

  @IsString()
  @IsOptional()
  response?: string;
}
