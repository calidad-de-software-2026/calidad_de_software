import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from 'src/config';
import { AuthGuard } from 'src/guards/auth_guards';
import { AdminGuard } from 'src/guards/admin.guard';

@Controller('admin/history')
@UseGuards(AuthGuard, AdminGuard)
export class AdminHistoryController {
  constructor(@Inject(NATS_SERVICE) private natsClient: ClientProxy) {}

  @Get()
  async findAllHistory() {
    return await firstValueFrom(
      this.natsClient.send('backend.admin.history.findAll', {})
    );
  }
}
