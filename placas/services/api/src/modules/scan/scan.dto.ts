import { Transform, Type } from 'class-transformer';
import { IsDateString, IsLatitude, IsLongitude, IsOptional, IsString, MaxLength } from 'class-validator';
import { normalizePlaca } from '../reports/dto/report.dto';

/** Campos del multipart de POST /scan (la foto va en "file"). Todo opcional salvo la foto. */
export class ScanDto {
  /** Si el usuario escribió la placa a mano, se usa en vez del OCR */
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : normalizePlaca(value)))
  @IsString()
  @MaxLength(20)
  placa?: string;

  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  longitude?: number;

  @IsOptional()
  @IsDateString()
  timestamp?: string;
}
