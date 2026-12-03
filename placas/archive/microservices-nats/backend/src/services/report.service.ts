import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReportEntity } from '../entitys/report';
import { CreateReportDto, UpdateReportDto, FindReportByIdDto, FindReportByPlacaDto, DeleteReportDto, FindReportsByUserDto } from '../dto/ReportDto';

@Injectable()
export class ReportService {
    constructor(
        @InjectRepository(ReportEntity)
        private reportRepository: Repository<ReportEntity>,
    ) { }

    async createReport(createReportDto: CreateReportDto) {
        try {
            const report = this.reportRepository.create(createReportDto);
            await this.reportRepository.save(report);
            return {
                status: 200,
                data: report
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al crear el reporte'
            };
        }
    }

    async findAllReports(findReportsByUserDto: FindReportsByUserDto) {
        try {
            const reports = await this.reportRepository.find({
                where: { userId: findReportsByUserDto.userId },
            });

            if (reports.length === 0) {
                return {
                    status: 404,
                    message: 'No se encontraron reportes para este usuario'
                };
            }

            return {
                status: 200,
                data: reports
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al obtener los reportes'
            };
        }
    }

    async findReportById(findReportByIdDto: FindReportByIdDto) {
        try {
            const report = await this.reportRepository.findOne({
                where: { id: findReportByIdDto.id },
            });

            if (!report) {
                return {
                    status: 404,
                    message: `Reporte con ID ${findReportByIdDto.id} no encontrado`
                };
            }

            return {
                status: 200,
                data: report
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al buscar el reporte'
            };
        }
    }

    async checkPlacaExists(findReportByPlacaDto: FindReportByPlacaDto) {
        try {
            const report = await this.reportRepository.findOne({
                where: { placa: findReportByPlacaDto.placa },
                order: { timestamp: 'DESC' }
            });

            if (!report) {
                return {
                    status: 404,
                    exists: false,
                    message: `La placa ${findReportByPlacaDto.placa} no tiene reportes registrados`
                };
            }

            return {
                status: 200,
                exists: true,
                data: report
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al verificar la placa'
            };
        }
    }

    async findReportsByPlaca(findReportByPlacaDto: FindReportByPlacaDto) {
        try {
            const reports = await this.reportRepository.find({
                where: { placa: findReportByPlacaDto.placa },
            });

            if (reports.length === 0) {
                return {
                    status: 404,
                    message: `No se encontraron reportes para la placa ${findReportByPlacaDto.placa}`
                };
            }

            return {
                status: 200,
                data: reports
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al buscar reportes por placa'
            };
        }
    }

    async updateReport(updateReportDto: UpdateReportDto) {
        try {
            const report = await this.reportRepository.findOne({
                where: { id: updateReportDto.id },
            });

            if (!report) {
                return {
                    status: 404,
                    message: `Reporte con ID ${updateReportDto.id} no encontrado`
                };
            }

            Object.assign(report, updateReportDto);
            await this.reportRepository.save(report);

            return {
                status: 200,
                data: report
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al actualizar el reporte'
            };
        }
    }

    async deleteReport(deleteReportDto: DeleteReportDto) {
        try {
            const report = await this.reportRepository.findOne({
                where: { id: deleteReportDto.id },
            });

            if (!report) {
                return {
                    status: 404,
                    message: `Reporte con ID ${deleteReportDto.id} no encontrado`
                };
            }

            await this.reportRepository.remove(report);

            return {
                status: 200,
                message: `Reporte con ID ${deleteReportDto.id} eliminado exitosamente`
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al eliminar el reporte'
            };
        }
    }
}
