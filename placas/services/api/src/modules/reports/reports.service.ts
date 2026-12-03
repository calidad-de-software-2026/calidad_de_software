import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { AuthUser, UserRole } from '../../common/types/auth-user';
import { defined } from '../../common/utils/defined';
import { CreateReportDto, normalizePlaca, UpdateReportDto } from './dto/report.dto';
import { Report } from './report.entity';

@Injectable()
export class ReportsService {
  constructor(@InjectRepository(Report) private readonly reports: Repository<Report>) {}

  async create(dto: CreateReportDto, user: AuthUser): Promise<Report> {
    await this.assertPlacaFree(dto.placa);
    const report = this.reports.create({
      placa: dto.placa,
      type: dto.type,
      color: dto.color,
      timestamp: dto.timestamp ? new Date(dto.timestamp) : new Date(),
      userId: user.id,
    });
    return this.reports.save(report);
  }

  findAll(): Promise<Report[]> {
    return this.reports.find({ order: { createdAt: 'DESC' } });
  }

  findByUser(userId: string): Promise<Report[]> {
    return this.reports.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  findByPlaca(placa: string): Promise<Report[]> {
    return this.reports.find({ where: { placa: normalizePlaca(placa) as string } });
  }

  /** Consulta pública: ¿esta placa está reportada? (la usa la cámara de la app) */
  async check(placa: string) {
    const report = await this.reports.findOne({ where: { placa: normalizePlaca(placa) as string } });
    return report
      ? { exists: true, data: report, message: `La placa ${report.placa} está reportada` }
      : { exists: false, data: null, message: `La placa ${normalizePlaca(placa)} no tiene reportes` };
  }

  /** Devuelve el reporte si existe y el usuario es su dueño o admin */
  async findOneFor(id: string, user: AuthUser): Promise<Report> {
    const report = await this.reports.findOne({ where: { id } });
    if (!report) throw new NotFoundException(`Reporte ${id} no encontrado`);
    if (report.userId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Este reporte no te pertenece');
    }
    return report;
  }

  async update(id: string, dto: UpdateReportDto, user: AuthUser): Promise<Report> {
    const report = await this.findOneFor(id, user);
    if (dto.placa && dto.placa !== report.placa) await this.assertPlacaFree(dto.placa);
    const { timestamp, ...rest } = defined(dto);
    Object.assign(report, rest, timestamp ? { timestamp: new Date(timestamp) } : {});
    return this.reports.save(report);
  }

  async remove(id: string, user: AuthUser): Promise<void> {
    const report = await this.findOneFor(id, user);
    await this.reports.remove(report);
  }

  async stats() {
    const total = await this.reports.count();
    const byUser = await this.reports
      .createQueryBuilder('r')
      .select('r.userId', 'userId')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('r.userId')
      .getRawMany<{ userId: string; count: number }>();
    return { total, byUser };
  }

  countBetween(start: Date, end: Date): Promise<number> {
    return this.reports.count({ where: { timestamp: Between(start, end) } });
  }

  private async assertPlacaFree(placa: string) {
    if (await this.reports.exists({ where: { placa } })) {
      throw new ConflictException(`La placa ${placa} ya está reportada`);
    }
  }
}
