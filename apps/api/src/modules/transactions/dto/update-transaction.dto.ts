import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { ReconciliationStatus } from '@prisma/client';

export class UpdateTransactionDto {
  /** `null` remove a classificação. */
  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  /** `null` desvincula o fornecedor/cliente. */
  @IsOptional()
  @IsUUID()
  partyId?: string | null;

  /** `null` desvincula o centro de custo. */
  @IsOptional()
  @IsUUID()
  costCenterId?: string | null;

  @IsOptional()
  @ApiPropertyOptional({ enum: ReconciliationStatus })
  @IsEnum(ReconciliationStatus)
  status?: ReconciliationStatus;

  /** Histórico do lançamento — vem do banco na importação, mas o usuário pode editar/anotar em cima. `null` limpa. */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  historico?: string | null;
}
