import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';

export class CostCenterDto {
  @IsString()
  @Length(1, 160)
  name: string;

  @IsOptional()
  @IsString()
  @Length(1, 30)
  code?: string;
}

/** PATCH: todos os campos opcionais; `isActive` permite desativar em vez de excluir. */
export class UpdateCostCenterDto extends PartialType(CostCenterDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
