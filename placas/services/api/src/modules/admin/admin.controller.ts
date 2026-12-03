import { BadRequestException, Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../../common/types/auth-user';
import { HistoryService } from '../history/history.service';
import { ReportsService } from '../reports/reports.service';

/** Endpoints solo para administradores */
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly reports: ReportsService,
    private readonly history: HistoryService,
  ) {}

  @Get('reports')
  allReports() {
    return this.reports.findAll();
  }

  @Get('reports/stats')
  async reportsStats() {
    const { total, byUser } = await this.reports.stats();
    return { totalReports: total, totalHistory: await this.history.count(), reportsByUser: byUser };
  }

  @Get('reports/user/:userId')
  reportsByUser(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.reports.findByUser(userId);
  }

  @Get('history')
  allHistory() {
    return this.history.findAll();
  }

  /** GET /admin/stats/date-range?startDate=2026-01-01&endDate=2026-12-31 */
  @Get('stats/date-range')
  async statsByDateRange(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    const start = new Date(startDate ?? '');
    const end = new Date(endDate ?? '');
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('startDate y endDate deben ser fechas válidas (YYYY-MM-DD)');
    }
    if (start > end) throw new BadRequestException('startDate debe ser anterior a endDate');

    const [reportsCount, historyCount] = await Promise.all([
      this.reports.countBetween(start, end),
      this.history.countBetween(start, end),
    ]);
    return {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      reportsCount,
      historyCount,
      total: reportsCount + historyCount,
    };
  }
}
