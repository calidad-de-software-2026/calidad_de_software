import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ReportService } from '../services/report.service';
import { CreateReportDto, UpdateReportDto, FindReportByIdDto, FindReportByPlacaDto, DeleteReportDto, FindReportsByUserDto } from '../dto/ReportDto';

@Controller()
export class ReportsController {
  constructor(private readonly reportService: ReportService) {}

  @MessagePattern('backend.report.create')
  async createReport(@Payload() createReportDto: CreateReportDto) {
    return await this.reportService.createReport(createReportDto);
  }

  @MessagePattern('backend.report.findAll')
  async findAllReports(@Payload() findReportsByUserDto: FindReportsByUserDto) {
    return await this.reportService.findAllReports(findReportsByUserDto);
  }

  @MessagePattern('backend.report.findById')
  async findReportById(@Payload() findReportByIdDto: FindReportByIdDto) {
    return await this.reportService.findReportById(findReportByIdDto);
  }

  @MessagePattern('backend.report.checkPlaca')
  async checkPlacaExists(@Payload() findReportByPlacaDto: FindReportByPlacaDto) {
    return await this.reportService.checkPlacaExists(findReportByPlacaDto);
  }

  @MessagePattern('backend.report.findByPlaca')
  async findReportsByPlaca(@Payload() findReportByPlacaDto: FindReportByPlacaDto) {
    return await this.reportService.findReportsByPlaca(findReportByPlacaDto);
  }

  @MessagePattern('backend.report.update')
  async updateReport(@Payload() updateReportDto: UpdateReportDto) {
    return await this.reportService.updateReport(updateReportDto);
  }

  @MessagePattern('backend.report.delete')
  async deleteReport(@Payload() deleteReportDto: DeleteReportDto) {
    return await this.reportService.deleteReport(deleteReportDto);
  }
}