import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { env } from './config/env';
import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthController } from './modules/health/health.controller';
import { HistoryModule } from './modules/history/history.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ScanModule } from './modules/scan/scan.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: env.db.host,
      port: env.db.port,
      username: env.db.user,
      password: env.db.password,
      database: env.db.name,
      autoLoadEntities: true,
      synchronize: env.db.sync,
      retryAttempts: 5,
      retryDelay: 3000,
    }),
    JwtModule.register({
      global: true,
      secret: env.jwt.secret,
      // jsonwebtoken tipa expiresIn como literal ("24h"); el valor ya viene validado
      signOptions: { expiresIn: env.jwt.expiresIn as unknown as number },
    }),
    AuthModule,
    ReportsModule,
    HistoryModule,
    AdminModule,
    ScanModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
