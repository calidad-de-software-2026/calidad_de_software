import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { ReportEntity } from '../entitys/report';
import { HistoryEntity } from '../entitys/History';
import { GetStatsByDateRangeDto } from '../dto/StatsDto';

@Injectable()
export class StatsService {
    constructor(
        @InjectRepository(ReportEntity)
        private reportRepository: Repository<ReportEntity>,
        @InjectRepository(HistoryEntity)
        private historyRepository: Repository<HistoryEntity>,
    ) { }

    async getStatsByDateRange(getStatsByDateRangeDto: GetStatsByDateRangeDto) {
        try {
            const { startDate, endDate } = getStatsByDateRangeDto;
            
            const start = new Date(startDate);
            const end = new Date(endDate);

            // Validar que las fechas sean válidas
            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return {
                    status: 400,
                    message: 'Fechas inválidas'
                };
            }

            // Validar que la fecha inicial sea menor a la final
            if (start > end) {
                return {
                    status: 400,
                    message: 'La fecha inicial debe ser menor a la fecha final'
                };
            }

            // Contar reportes en el rango de fechas
            const reportsCount = await this.reportRepository.count({
                where: {
                    timestamp: Between(start, end)
                }
            });

            // Contar historiales en el rango de fechas
            const historyCount = await this.historyRepository.count({
                where: {
                    timestamp: Between(start, end)
                }
            });

            return {
                status: 200,
                data: {
                    startDate: start.toISOString(),
                    endDate: end.toISOString(),
                    reportsCount,
                    historyCount,
                    total: reportsCount + historyCount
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
