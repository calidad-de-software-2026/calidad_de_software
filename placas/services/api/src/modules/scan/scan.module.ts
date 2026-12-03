import { Module } from '@nestjs/common';
import { HistoryModule } from '../history/history.module';
import { ReportsModule } from '../reports/reports.module';
import { OcrService } from './ocr.service';
import { ScanController } from './scan.controller';

@Module({
  imports: [ReportsModule, HistoryModule],
  controllers: [ScanController],
  providers: [OcrService],
})
export class ScanModule {}
