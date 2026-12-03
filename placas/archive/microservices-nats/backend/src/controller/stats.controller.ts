import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { StatsService } from '../services/stats.service';
import { GetStatsByDateRangeDto } from '../dto/StatsDto';

@Controller()
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @MessagePattern('backend.stats.byDateRange')
  async getStatsByDateRange(@Payload() getStatsByDateRangeDto: GetStatsByDateRangeDto) {
    return await this.statsService.getStatsByDateRange(getStatsByDateRangeDto);
  }
}
