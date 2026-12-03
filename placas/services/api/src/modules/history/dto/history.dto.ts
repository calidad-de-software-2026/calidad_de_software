import { Type } from 'class-transformer';
import { IsDateString, IsLatitude, IsLongitude, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

class LocationDto {
  /** Si no se envía, se usa la fecha actual */
  @IsOptional()
  @IsDateString({}, { message: 'timestamp debe ser una fecha ISO (ej. 2026-11-30T20:00:00Z)' })
  timestamp?: string;

  // @Type convierte "4.6" -> 4.6 (necesario en multipart, donde todo llega como texto)
  @Type(() => Number)
  @IsLatitude()
  latitude: number;

  @Type(() => Number)
  @IsLongitude()
  longitude: number;
}

/** Campos del formulario multipart de POST /files/upload-history (la foto va en "file") */
export class UploadHistoryDto extends LocationDto {
  @IsUUID()
  reportId: string;
}

export class CreateHistoryDto extends UploadHistoryDto {
  @IsString()
  @IsNotEmpty()
  photo: string;
}

export class UpdateHistoryDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  photo?: string;

  @IsOptional()
  @IsDateString()
  timestamp?: string;

  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  longitude?: number;
}
