import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReportEntity } from '../entitys/report';
import { HistoryEntity } from '../entitys/History';

@Injectable()
export class AdminReportService {
    constructor(
        @InjectRepository(ReportEntity)
        private reportRepository: Repository<ReportEntity>,
        @InjectRepository(HistoryEntity)
        private historyRepository: Repository<HistoryEntity>,
    ) { }

    async findAllReportsAdmin() {
        try {
            const reports = await this.reportRepository.find();

            if (reports.length === 0) {
                return {
                    status: 404,
                    message: 'No se encontraron reportes en el sistema'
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

    async findReportsByUserId(userId: string) {
        try {
            const reports = await this.reportRepository.find({
                where: { userId },
            });

            if (reports.length === 0) {
                return {
                    status: 404,
                    message: `No se encontraron reportes para el usuario ${userId}`
                };
            }

            return {
                status: 200,
                data: reports
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al buscar reportes del usuario'
            };
        }
    }

    async getReportsStats() {
        try {
            const totalReports = await this.reportRepository.count();
            const totalHistory = await this.historyRepository.count();
            
            const reportsByUser = await this.reportRepository
                .createQueryBuilder('report')
                .select('report.userId', 'userId')
                .addSelect('COUNT(*)', 'count')
                .groupBy('report.userId')
                .getRawMany();

            return {
                status: 200,
                data: {
                    totalReports,
                    totalHistory,
                    reportsByUser
                }
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al obtener estadísticas'
            };
        }
    }
}
