import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  IsArray,
  ValidateNested,
  IsBoolean,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AnswerDto {
  @IsString()
  @IsNotEmpty()
  answerText: string;

  // Was @IsString(), which rejected every answer marked correct.
  @IsBoolean()
  @IsOptional()
  isCorrect?: boolean;
}

export class CreateQuestionDto {
  @IsIn(['MCQ', 'TF', 'SHORT'])
  questionType: string;

  @IsString()
  @IsNotEmpty()
  questionText: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  pointsValue?: number;

  @IsString()
  @IsOptional()
  explanation?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  @IsOptional()
  answers?: AnswerDto[];
}
