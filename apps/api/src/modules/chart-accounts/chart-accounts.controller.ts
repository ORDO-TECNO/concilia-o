import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ChartAccountsService } from './chart-accounts.service';
import { ChartAccountDto, UpdateChartAccountDto } from './dto/chart-account.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CompanyAccessGuard } from '../../common/guards/company-access.guard';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@ApiTags('chart-accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class ChartAccountsController {
  constructor(private readonly chartAccountsService: ChartAccountsService) {}

  @UseGuards(CompanyAccessGuard)
  @Get('companies/:companyId/chart-accounts')
  list(@Param('companyId') companyId: string, @Query('flat') flat?: string) {
    return this.chartAccountsService.list(companyId, flat === 'true');
  }

  @UseGuards(CompanyAccessGuard)
  @Post('companies/:companyId/chart-accounts')
  create(@Param('companyId') companyId: string, @Body() dto: ChartAccountDto) {
    return this.chartAccountsService.create(companyId, dto);
  }

  @UseGuards(CompanyAccessGuard)
  @Get('companies/:companyId/chart-accounts/export')
  async exportList(
    @Param('companyId') companyId: string,
    @Query('format') format: 'csv' | 'xlsx' = 'csv',
    @Res() res: Response,
  ) {
    const { buffer, filename, contentType } = await this.chartAccountsService.exportList(companyId, format);
    res.set({ 'Content-Type': contentType, 'Content-Disposition': `attachment; filename="${filename}"` });
    res.send(buffer);
  }

  @Patch('chart-accounts/:id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateChartAccountDto,
  ) {
    return this.chartAccountsService.update(user.userId, id, dto);
  }

  @Delete('chart-accounts/:id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.chartAccountsService.remove(user.userId, id);
  }
}
