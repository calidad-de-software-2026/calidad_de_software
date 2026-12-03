import { Module } from '@nestjs/common';
import { HistoryModule } from '../history/history.module';
import { ReportsModule } from '../reports/reports.module';
import { AdminController } from './admin.controller';

@Module({
  imports: [ReportsModule, HistoryModule],
  controllers: [AdminController],
})
export class AdminModule {}
