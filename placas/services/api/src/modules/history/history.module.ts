import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Report } from '../reports/report.entity';
import { FilesController } from './files.controller';
import { HistoryController } from './history.controller';
import { History } from './history.entity';
import { HistoryService } from './history.service';

@Module({
  imports: [TypeOrmModule.forFeature([History, Report])],
  controllers: [HistoryController, FilesController],
  providers: [HistoryService],
  exports: [HistoryService],
})
export class HistoryModule {}
