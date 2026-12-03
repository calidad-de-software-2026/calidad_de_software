import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HistoryEntity } from '../entitys/History';
import { ReportEntity } from '../entitys/report';
import { CreateHistoryDto, UpdateHistoryDto, FindHistoryByIdDto, FindHistoryByReportDto, DeleteHistoryDto } from '../dto/HistoryDto';

@Injectable()
export class HistoryService {
    constructor(
        @InjectRepository(HistoryEntity)
        private historyRepository: Repository<HistoryEntity>,
        @InjectRepository(ReportEntity)
        private reportRepository: Repository<ReportEntity>,
    ) { }

    async createHistory(createHistoryDto: CreateHistoryDto) {
        try {
            const history = this.historyRepository.create(createHistoryDto);
            await this.historyRepository.save(history);
            return {
                status: 200,
                data: history
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al crear el historial'
            };
        }
    }

    async findAllHistoryByReport(findHistoryByReportDto: FindHistoryByReportDto) {
        try {
            const history = await this.historyRepository.find({
                where: { reportId: findHistoryByReportDto.reportId },
                order: { timestamp: 'DESC' }
            });

            if (history.length === 0) {
                return {
                    status: 404,
                    message: 'No se encontró historial para este reporte'
                };
            }

            return {
                status: 200,
                data: history
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al obtener el historial'
            };
        }
    }

    async findHistoryById(findHistoryByIdDto: FindHistoryByIdDto) {
        try {
            const history = await this.historyRepository.findOne({
                where: { id: findHistoryByIdDto.id },
            });

            if (!history) {
                return {
                    status: 404,
                    message: `Historial con ID ${findHistoryByIdDto.id} no encontrado`
                };
            }

            return {
                status: 200,
                data: history
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al buscar el historial'
            };
        }
    }

    async updateHistory(updateHistoryDto: UpdateHistoryDto) {
        try {
            const history = await this.historyRepository.findOne({
                where: { id: updateHistoryDto.id },
            });

            if (!history) {
                return {
                    status: 404,
                    message: `Historial con ID ${updateHistoryDto.id} no encontrado`
                };
            }

            Object.assign(history, updateHistoryDto);
            await this.historyRepository.save(history);

            return {
                status: 200,
                data: history
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al actualizar el historial'
            };
        }
    }

    async deleteHistory(deleteHistoryDto: DeleteHistoryDto) {
        try {
            const history = await this.historyRepository.findOne({
                where: { id: deleteHistoryDto.id },
            });

            if (!history) {
                return {
                    status: 404,
                    message: `Historial con ID ${deleteHistoryDto.id} no encontrado`
                };
            }

            await this.historyRepository.remove(history);

            return {
                status: 200,
                message: `Historial con ID ${deleteHistoryDto.id} eliminado exitosamente`
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al eliminar el historial'
            };
        }
    }

    async findAllHistoryAdmin() {
        try {
            const history = await this.historyRepository.find({
                order: { timestamp: 'DESC' }
            });

            if (history.length === 0) {
                return {
                    status: 404,
                    message: 'No se encontró historial'
                };
            }

            const formattedHistory = await Promise.all(
                history.map(async (h) => {
                    const report = await this.reportRepository.findOne({
                        where: { id: h.reportId }
                    });
                    
                    return {
                        id: h.id,
                        photo: h.photo,
                        timestamp: h.timestamp,
                        latitude: h.latitude,
                        longitude: h.longitude,
                        reportId: h.reportId,
                        placa: report?.placa || null
                    };
                })
            );

            return {
                status: 200,
                data: formattedHistory
            };
        } catch (error) {
            return {
                status: 500,
                message: error.message || 'Error al obtener el historial'
            };
        }
    }
}
