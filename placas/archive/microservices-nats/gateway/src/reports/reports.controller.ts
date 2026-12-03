import { Controller, Post, Body, Get, Param, Put, Delete, Inject, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from 'src/config';
import { AuthGuard } from 'src/guards/auth_guards';
import { User } from 'src/decorator';
import type { CurrentUser } from 'src/interfaces/current-user.interfaces';

@Controller('reports')
export class ReportsController {
  constructor(@Inject(NATS_SERVICE) private natsClient: ClientProxy) {}

  @Post()
  @UseGuards(AuthGuard)
  async createReport(
    @Body() createReportDto: { placa: string; timestamp: Date; type: string; color: string },
    @User() user: CurrentUser
  ) {
    return await firstValueFrom(
      this.natsClient.send('backend.report.create', { 
        ...createReportDto,
        userId: user.idUser
      })
    );
  }

  @Get()
  @UseGuards(AuthGuard)
  async findAllReports(@User() user: CurrentUser) {
    return await firstValueFrom(
      this.natsClient.send('backend.report.findAll', { userId: user.idUser })
    );
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  async findReportById(@Param('id') id: string) {
    return await firstValueFrom(
      this.natsClient.send('backend.report.findById', { id })
    );
  }

  @Get('check/:placa')
  async checkPlaca(@Param('placa') placa: string) {
    return await firstValueFrom(
      this.natsClient.send('backend.report.checkPlaca', { placa })
    );
  }

  @Get('placa/:placa')
  @UseGuards(AuthGuard)
  async findReportsByPlaca(@Param('placa') placa: string) {
    return await firstValueFrom(
      this.natsClient.send('backend.report.findByPlaca', { placa })
    );
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  async updateReport(@Param('id') id: string, @Body() updateData: { placa?: string; timestamp?: Date; type?: string; color?: string }) {
    return await firstValueFrom(
      this.natsClient.send('backend.report.update', { id, ...updateData })
    );
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async deleteReport(@Param('id') id: string) {
    return await firstValueFrom(
      this.natsClient.send('backend.report.delete', { id })
    );
  }
}
