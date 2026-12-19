import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { ChartAccountNature } from '@prisma/client';

export class ChartAccountDto {
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsString()
  @Length(1, 20)
  code?: string;

  @IsString()
  @Length(1, 120)
  name: string;

  @IsOptional()
  @ApiPropertyOptional({ enum: ChartAccountNature })
  @IsEnum(ChartAccountNature)
  nature?: ChartAccountNature;
}

/** PATCH: todos os campos opcionais; `isActive` permite desativar em vez de excluir. */
export class UpdateChartAccountDto extends PartialType(ChartAccountDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
