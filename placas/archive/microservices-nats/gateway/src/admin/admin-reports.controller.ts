import { Controller, Get, Param, Inject, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from 'src/config';
import { AuthGuard } from 'src/guards/auth_guards';
import { AdminGuard } from 'src/guards/admin.guard';

@Controller('admin/reports')
@UseGuards(AuthGuard, AdminGuard)
export class AdminReportsController {
  constructor(@Inject(NATS_SERVICE) private natsClient: ClientProxy) {}

  @Get()
  async findAllReports() {
    return await firstValueFrom(
      this.natsClient.send('backend.admin.report.findAll', {})
    );
  }
  
  @Get('user/:userId')
  async findReportsByUserId(@Param('userId') userId: string) {
    return await firstValueFrom(
      this.natsClient.send('backend.admin.report.findByUserId', { userId })
    );
  }

  @Get('stats')
  async getReportsStats() {
    return await firstValueFrom(
      this.natsClient.send('backend.admin.report.stats', {})
    );
  }
}
