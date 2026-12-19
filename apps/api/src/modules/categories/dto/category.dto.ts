import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { CategoryKind, DFCLine } from '@prisma/client';

export class CategoryDto {
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsString()
  @Length(1, 120)
  name: string;

  @ApiProperty({ enum: CategoryKind })
  @IsEnum(CategoryKind)
  kind: CategoryKind;

  /** Declara a categoria como agrupadora já na criação — não recebe lançamentos mesmo sem subcategorias ainda. */
  @IsOptional()
  @IsBoolean()
  isGroup?: boolean;

  /** Legado/opcional — a DFC está congelada, não é exigida pra a categoria ser usável. */
  @IsOptional()
  @ApiPropertyOptional({ enum: DFCLine })
  @IsEnum(DFCLine)
  dfcLine?: DFCLine;

  /** Link opcional para uma conta-folha do Plano de Contas (relatórios flexíveis, independente da DFC acima). */
  @IsOptional()
  @IsUUID()
  chartAccountId?: string;
}

/** PATCH: todos os campos opcionais; `isActive` permite desativar em vez de excluir. */
export class UpdateCategoryDto extends PartialType(CategoryDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
