import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { AuthGuard } from '../guards/auth_guards';
import { User } from 'src/decorator';
import type { CurrentUser } from 'src/interfaces/current-user.interfaces';
import { NATS_SERVICE } from 'src/config';
import { CreateHistoryDto } from './dto/create-history.dto';
import { UpdateHistoryDto } from './dto/update-history.dto';
 

@Controller('history')

export class HistoryController {
  constructor(
    @Inject(NATS_SERVICE) private readonly natsClient: ClientProxy,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  async create(
    @Body() createHistoryDto: CreateHistoryDto,
  ) {
    const response = await firstValueFrom(
      this.natsClient.send('backend.history.create', createHistoryDto),
    );
    return response;
  }

  @Get('report/:reportId')
  async findByReport(@Param('reportId') reportId: string) {
    const response = await firstValueFrom(
      this.natsClient.send('backend.history.findByReport', { reportId }),
    );
    return response;
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  async findOne(@Param('id') id: string) {
    const response = await firstValueFrom(
      this.natsClient.send('backend.history.findById', { id }),
    );
    return response;
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  async update(
    @Param('id') id: string,
    @Body() updateHistoryDto: UpdateHistoryDto,
  ) {
    const response = await firstValueFrom(
      this.natsClient.send('backend.history.update', {
        id,
        ...updateHistoryDto,
      }),
    );
    return response;
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async remove(@Param('id') id: string) {
    const response = await firstValueFrom(
      this.natsClient.send('backend.history.delete', { id }),
    );
    return response;
  }
}
