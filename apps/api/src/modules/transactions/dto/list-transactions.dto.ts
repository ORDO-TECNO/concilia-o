import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { ChartAccountNature, ReconciliationStatus, TransactionType } from '@prisma/client';

export class ListTransactionsQueryDto {
  @IsOptional()
  @IsUUID()
  bankAccountId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  /** Só lançamentos ainda sem categoria (fila de classificação). Tem precedência sobre categoryId. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  uncategorized?: boolean;

  @IsOptional()
  @IsUUID()
  partyId?: string;

  @IsOptional()
  @IsUUID()
  costCenterId?: string;

  /** Filtra pela natureza da conta do Plano de Contas vinculada à categoria (?natures=RECEITA,IMPOSTO). */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',') : value))
  @IsArray()
  @ApiPropertyOptional({ enum: ChartAccountNature, isArray: true })
  @IsEnum(ChartAccountNature, { each: true })
  natures?: ChartAccountNature[];

  /** Filtra por uma conta específica do Plano de Contas vinculada à categoria — usado pelo relatório de Saída. */
  @IsOptional()
  @IsUUID()
  chartAccountId?: string;

  @IsOptional()
  @ApiPropertyOptional({ enum: ReconciliationStatus })
  @IsEnum(ReconciliationStatus)
  status?: ReconciliationStatus;

  /** Entradas (CREDITO) ou saídas (DEBITO) — usado pelos relatórios fixos. */
  @IsOptional()
  @ApiPropertyOptional({ enum: TransactionType })
  @IsEnum(TransactionType)
  type?: TransactionType;

  /** Busca "OU" em descrição/histórico/documento — usada pela busca geral de Lançamentos. */
  @IsOptional()
  @IsString()
  search?: string;

  /** Filtro dedicado de descrição (contém) — independente de `historico`, usado pelos relatórios. */
  @IsOptional()
  @IsString()
  description?: string;

  /** Filtro dedicado de histórico (contém) — independente de `description`, usado pelos relatórios. */
  @IsOptional()
  @IsString()
  historico?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  pageSize?: number = 50;

  @IsOptional()
  @IsIn(['date', 'amount', 'description', 'historico', 'status', 'categoryName', 'costCenterName'])
  sortBy?: 'date' | 'amount' | 'description' | 'historico' | 'status' | 'categoryName' | 'costCenterName' = 'date';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDir?: 'asc' | 'desc' = 'desc';
}
