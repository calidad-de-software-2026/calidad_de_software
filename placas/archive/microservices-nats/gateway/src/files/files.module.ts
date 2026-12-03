import { Module } from '@nestjs/common';
import { FilesController } from './public.controller';
import { NatsModule } from 'src/transport/nast.module';


@Module({
  imports: [  NatsModule,],
  controllers: [FilesController],
})
export class FilesModule { }
