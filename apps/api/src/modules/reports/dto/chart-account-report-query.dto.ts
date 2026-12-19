import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsEnum, IsIn, IsOptional, IsUUID } from 'class-validator';
import { ChartAccountNature } from '@prisma/client';
import { YearQueryDto } from '../../../common/dto/year-query.dto';

export class ChartAccountReportQueryDto extends YearQueryDto {
  /** `?natures=RECEITA,IMPOSTO` — sem filtro mostra a árvore inteira. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',') : value))
  @IsArray()
  @ApiPropertyOptional({ enum: ChartAccountNature, isArray: true })
  @IsEnum(ChartAccountNature, { each: true })
  natures?: ChartAccountNature[];

  @IsOptional()
  @IsUUID()
  costCenterId?: string;

  @IsOptional()
  @IsUUID()
  bankAccountId?: string;
}

export class ChartAccountReportExportQueryDto extends ChartAccountReportQueryDto {
  @IsOptional()
  @IsIn(['csv', 'xlsx'])
  format?: 'csv' | 'xlsx';
}
