import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CompanyAccessGuard } from '../../common/guards/company-access.guard';
import { resolveYear } from '../../common/dto/year-query.dto';
import { ChartAccountReportExportQueryDto, ChartAccountReportQueryDto } from './dto/chart-account-report-query.dto';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CompanyAccessGuard)
@Controller()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('companies/:companyId/reports/chart-accounts')
  getChartAccountsReport(@Param('companyId') companyId: string, @Query() query: ChartAccountReportQueryDto) {
    return this.reportsService.getChartAccountsReport(companyId, {
      year: resolveYear(query),
      natures: query.natures,
      costCenterId: query.costCenterId,
      bankAccountId: query.bankAccountId,
    });
  }

  @Get('companies/:companyId/reports/chart-accounts/export')
  async export(
    @Param('companyId') companyId: string,
    @Query() query: ChartAccountReportExportQueryDto,
    @Res() res: Response,
  ) {
    const { buffer, filename, contentType } = await this.reportsService.exportChartAccountsReport(
      companyId,
      {
        year: resolveYear(query),
        natures: query.natures,
        costCenterId: query.costCenterId,
        bankAccountId: query.bankAccountId,
      },
      query.format ?? 'csv',
    );
    res.set({
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    res.send(buffer);
  }
}
