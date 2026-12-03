import { Module } from '@nestjs/common';
import { NatsModule } from './transport/nast.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { env } from './config';
import { UserEntity } from './entitys/user';
import { ReportEntity } from './entitys/report';
import { HistoryEntity } from './entitys/History';
import { NotificationsEntity } from './entitys/Notifications';
import { ReportsController } from './controller/report.controller';
import { AdminReportController } from './controller/admin-report.controller';
import { HistoryController } from './controller/history.controller';
import { StatsController } from './controller/stats.controller';
import { ReportService } from './services/report.service';
import { AdminReportService } from './services/admin-report.service';
import { HistoryService } from './services/history.service';
import { StatsService } from './services/stats.service';
 
@Module({
  imports: [
    NatsModule,
    TypeOrmModule.forRoot({
      type: 'postgres', 
      host: env.postgresHost,
      port: 5432,
      username: env.postgresUser,
      password: env.postgresPassword,
      database: env.dbName,
      entities: [UserEntity, ReportEntity, HistoryEntity, NotificationsEntity],
      synchronize: true,    
    }),
    TypeOrmModule.forFeature([ReportEntity, UserEntity, HistoryEntity, NotificationsEntity]),
  ],
  controllers: [ReportsController, AdminReportController, HistoryController, StatsController],
  providers: [ReportService, AdminReportService, HistoryService, StatsService],
})
export class AppModule {}
