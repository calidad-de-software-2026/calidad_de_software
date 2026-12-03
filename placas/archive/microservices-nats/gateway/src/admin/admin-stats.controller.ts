import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from 'src/config';
import { AuthGuard } from 'src/guards/auth_guards';
import { AdminGuard } from 'src/guards/admin.guard';

@Controller('admin/stats')
@UseGuards(AuthGuard, AdminGuard)
export class AdminStatsController {
  constructor(@Inject(NATS_SERVICE) private natsClient: ClientProxy) {}

  @Get('date-range')
  async getStatsByDateRange(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return await firstValueFrom(
      this.natsClient.send('backend.stats.byDateRange', { startDate, endDate })
    );
  }
}
