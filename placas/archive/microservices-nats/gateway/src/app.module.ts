import { Module } from '@nestjs/common';
import { AuthController } from './auth/auth.controller';
import { ReportsController } from './reports/reports.controller';
import { AdminReportsController } from './admin/admin-reports.controller';
import { AdminStatsController } from './admin/admin-stats.controller';
import { AdminHistoryController } from './admin/admin-history.controller';
import { HistoryController } from './history/history.controller';
import { NatsModule } from './transport/nast.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { env } from './config';
import { FilesModule } from './files/files.module';

@Module({
  imports: [
    NatsModule,
    FilesModule,
    // 📂 Archivos públicos y privados
      ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'), // 👈 esta es la carpeta real
      serveRoot: '/uploads', // accesible desde http://localhost:3000/uploads/archivo.png
    }),

    // 🔒 Archivos privados
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'private/uploads'),
      serveRoot: '/private', // accesibles desde http://localhost:3000/private/xxx.pdf
    }),
  ],
  controllers: [AuthController, ReportsController, AdminReportsController, AdminStatsController, AdminHistoryController, HistoryController],
  providers: [],
})
export class AppModule { }
