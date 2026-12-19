import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CostCentersService } from './cost-centers.service';
import { CostCenterDto, UpdateCostCenterDto } from './dto/cost-center.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CompanyAccessGuard } from '../../common/guards/company-access.guard';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@ApiTags('cost-centers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class CostCentersController {
  constructor(private readonly costCentersService: CostCentersService) {}

  @UseGuards(CompanyAccessGuard)
  @Get('companies/:companyId/cost-centers')
  list(@Param('companyId') companyId: string, @Query('search') search?: string) {
    return this.costCentersService.list(companyId, search);
  }

  @UseGuards(CompanyAccessGuard)
  @Post('companies/:companyId/cost-centers')
  create(@Param('companyId') companyId: string, @Body() dto: CostCenterDto) {
    return this.costCentersService.create(companyId, dto);
  }

  @UseGuards(CompanyAccessGuard)
  @Get('companies/:companyId/cost-centers/export')
  async exportList(
    @Param('companyId') companyId: string,
    @Query('format') format: 'csv' | 'xlsx' = 'csv',
    @Res() res: Response,
  ) {
    const { buffer, filename, contentType } = await this.costCentersService.exportList(companyId, format);
    res.set({ 'Content-Type': contentType, 'Content-Disposition': `attachment; filename="${filename}"` });
    res.send(buffer);
  }

  @Patch('cost-centers/:id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateCostCenterDto) {
    return this.costCentersService.update(user.userId, id, dto);
  }

  @Delete('cost-centers/:id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.costCentersService.remove(user.userId, id);
  }
}
