import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AdminReportService } from '../services/admin-report.service';

@Controller()
export class AdminReportController {
  constructor(private readonly adminReportService: AdminReportService) {}

  @MessagePattern('backend.admin.report.findAll')
  async findAllReportsAdmin() {
    return await this.adminReportService.findAllReportsAdmin();
  }

  @MessagePattern('backend.admin.report.findByUserId')
  async findReportsByUserId(@Payload() payload: { userId: string }) {
    return await this.adminReportService.findReportsByUserId(payload.userId);
  }

  @MessagePattern('backend.admin.report.stats')
  async getReportsStats() {
    return await this.adminReportService.getReportsStats();
  }
}
