import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { AuthUser } from '../../common/types/auth-user';
import { CreateHistoryDto, UpdateHistoryDto } from './dto/history.dto';
import { HistoryService } from './history.service';

@Controller('history')
@UseGuards(JwtAuthGuard)
export class HistoryController {
  constructor(private readonly history: HistoryService) {}

  @Post()
  create(@Body() dto: CreateHistoryDto, @CurrentUser() user: AuthUser) {
    return this.history.create(dto, user);
  }

  @Get()
  findMine(@CurrentUser() user: AuthUser) {
    return this.history.findMine(user);
  }

  @Get('report/:reportId')
  findByReport(@Param('reportId', ParseUUIDPipe) reportId: string) {
    return this.history.findByReport(reportId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.history.findOne(id);
  }

  @Put(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateHistoryDto, @CurrentUser() user: AuthUser) {
    return this.history.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.history.remove(id, user);
  }
}
