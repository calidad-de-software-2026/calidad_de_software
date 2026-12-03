import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
 
import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';
import { UserEntity } from './entities/user.entity';
import { env } from './config';
import { NatsModule } from './transport/nast.module';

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
      entities: [UserEntity],
      synchronize: true,
    }),
    TypeOrmModule.forFeature([UserEntity]),
    JwtModule.register({
      secret: env.jwtSecret,
      signOptions: { expiresIn: '24h' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AppModule {}
