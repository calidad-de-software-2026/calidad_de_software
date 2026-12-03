import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { AuthUser, UserRole } from '../../common/types/auth-user';
import { defined } from '../../common/utils/defined';
import { Report } from '../reports/report.entity';
import { CreateHistoryDto, UpdateHistoryDto } from './dto/history.dto';
import { History } from './history.entity';

/** Forma pública de un avistamiento: incluye la placa del reporte */
export type HistoryView = Omit<History, 'report'> & { placa: string | null };

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(History) private readonly history: Repository<History>,
    @InjectRepository(Report) private readonly reports: Repository<Report>,
  ) {}

  async create(dto: CreateHistoryDto, user: AuthUser): Promise<HistoryView> {
    const report = await this.reports.findOne({ where: { id: dto.reportId } });
    if (!report) throw new NotFoundException(`Reporte ${dto.reportId} no encontrado`);

    const saved = await this.history.save(
      this.history.create({
        reportId: dto.reportId,
        photo: dto.photo,
        latitude: dto.latitude,
        longitude: dto.longitude,
        timestamp: dto.timestamp ? new Date(dto.timestamp) : new Date(),
        userId: user.id,
      }),
    );
    return toView({ ...saved, report });
  }

  /** Avistamientos que registró el usuario o que pertenecen a sus reportes */
  async findMine(user: AuthUser): Promise<HistoryView[]> {
    const rows = await this.history.find({
      where: [{ userId: user.id }, { report: { userId: user.id } }],
      relations: { report: true },
      order: { timestamp: 'DESC' },
    });
    return rows.map(toView);
  }

  async findAll(): Promise<HistoryView[]> {
    const rows = await this.history.find({ relations: { report: true }, order: { timestamp: 'DESC' } });
    return rows.map(toView);
  }

  async findByReport(reportId: string): Promise<HistoryView[]> {
    const rows = await this.history.find({
      where: { reportId },
      relations: { report: true },
      order: { timestamp: 'DESC' },
    });
    return rows.map(toView);
  }

  async findOne(id: string): Promise<HistoryView> {
    return toView(await this.getOrFail(id));
  }

  async update(id: string, dto: UpdateHistoryDto, user: AuthUser): Promise<HistoryView> {
    const entry = await this.getOrFail(id);
    this.assertCanEdit(entry, user);
    const { timestamp, ...rest } = defined(dto);
    Object.assign(entry, rest, timestamp ? { timestamp: new Date(timestamp) } : {});
    return toView(await this.history.save(entry));
  }

  async remove(id: string, user: AuthUser): Promise<void> {
    const entry = await this.getOrFail(id);
    this.assertCanEdit(entry, user);
    await this.history.remove(entry);
  }

  count(): Promise<number> {
    return this.history.count();
  }

  countBetween(start: Date, end: Date): Promise<number> {
    return this.history.count({ where: { timestamp: Between(start, end) } });
  }

  private async getOrFail(id: string): Promise<History> {
    const entry = await this.history.findOne({ where: { id }, relations: { report: true } });
    if (!entry) throw new NotFoundException(`Historial ${id} no encontrado`);
    return entry;
  }

  private assertCanEdit(entry: History, user: AuthUser) {
    if (entry.userId !== user.id && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Solo quien registró el avistamiento o un admin puede modificarlo');
    }
  }
}

function toView({ report, ...h }: History): HistoryView {
  return { ...h, placa: report?.placa ?? null };
}
