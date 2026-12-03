import { BadRequestException, Body, Controller, HttpCode, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import type { Request } from 'express';
import { readFile, unlink } from 'node:fs/promises';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { AuthUser } from '../../common/types/auth-user';
import { ImageUpload, publicUrl } from '../../common/upload/image-upload';
import { HistoryService } from '../history/history.service';
import { ReportsService } from '../reports/reports.service';
import { OcrService } from './ocr.service';
import { pickPlate } from './plate-reader';
import { ScanDto } from './scan.dto';

/**
 * POST /scan  (multipart: file + latitude? + longitude? + placa? + timestamp?)
 *
 * Lo usa la app móvil: envía una foto, la API lee la placa (OCR), comprueba si está
 * reportada y, si lo está y hay GPS, registra el avistamiento con la foto.
 * Las placas NO reportadas no se guardan ni se denuncian.
 */
@Controller('scan')
@UseGuards(JwtAuthGuard)
export class ScanController {
  constructor(
    private readonly ocr: OcrService,
    private readonly reports: ReportsService,
    private readonly history: HistoryService,
  ) {}

  @Post()
  @HttpCode(200)
  @UseInterceptors(ImageUpload())
  async scan(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: ScanDto,
    @Req() req: Request,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file) throw new BadRequestException('Falta la foto en el campo "file"');
    const discard = () => unlink(file.path).catch(() => undefined);

    // Placa escrita a mano => no hace falta OCR
    const reading = dto.placa
      ? { placa: dto.placa, provider: 'manual' as const, text: '', confidence: null, reason: undefined }
      : pickPlate(await this.ocr.read(await readFile(file.path)));
    const placa = reading.placa;
    const ocr = { provider: reading.provider, text: reading.text, confidence: reading.confidence };
    const text = reading.text;

    if (!placa) {
      await discard();
      return { found: false, placa: null, reported: false, text, ocr, message: reading.reason ?? 'No se detectó ninguna placa.' };
    }

    const check = await this.reports.check(placa);
    if (!check.exists || !check.data) {
      await discard();
      return { found: true, placa, reported: false, text, ocr, message: `${placa}: sin reportes` };
    }

    const hasGps = dto.latitude !== undefined && dto.longitude !== undefined;
    if (!hasGps) {
      await discard();
      return {
        found: true, placa, reported: true, report: check.data, sighting: null, text, ocr,
        message: `🚨 ${placa} está REPORTADA. Activa la ubicación para registrar el avistamiento.`,
      };
    }

    const sighting = await this.history.create(
      {
        reportId: check.data.id,
        photo: publicUrl(req, file.filename),
        latitude: dto.latitude as number,
        longitude: dto.longitude as number,
        timestamp: dto.timestamp,
      },
      user,
    );
    return {
      found: true, placa, reported: true, report: check.data, sighting, text, ocr,
      message: `🚨 ${placa} está REPORTADA. Avistamiento registrado.`,
    };
  }
}
