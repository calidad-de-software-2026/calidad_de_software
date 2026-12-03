import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { HistoryService } from '../services/history.service';
import { CreateHistoryDto, UpdateHistoryDto, FindHistoryByIdDto, FindHistoryByReportDto, DeleteHistoryDto } from '../dto/HistoryDto';

@Controller()
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @MessagePattern('backend.history.create')
  async createHistory(@Payload() createHistoryDto: CreateHistoryDto) {
    return await this.historyService.createHistory(createHistoryDto);
  }

  @MessagePattern('backend.history.findByReport')
  async findAllHistoryByReport(@Payload() findHistoryByReportDto: FindHistoryByReportDto) {
    return await this.historyService.findAllHistoryByReport(findHistoryByReportDto);
  }

  @MessagePattern('backend.history.findById')
  async findHistoryById(@Payload() findHistoryByIdDto: FindHistoryByIdDto) {
    return await this.historyService.findHistoryById(findHistoryByIdDto);
  }

  @MessagePattern('backend.history.update')
  async updateHistory(@Payload() updateHistoryDto: UpdateHistoryDto) {
    return await this.historyService.updateHistory(updateHistoryDto);
  }

  @MessagePattern('backend.history.delete')
  async deleteHistory(@Payload() deleteHistoryDto: DeleteHistoryDto) {
    return await this.historyService.deleteHistory(deleteHistoryDto);
  }

  @MessagePattern('backend.admin.history.findAll')
  async findAllHistoryAdmin() {
    return await this.historyService.findAllHistoryAdmin();
  }
}
