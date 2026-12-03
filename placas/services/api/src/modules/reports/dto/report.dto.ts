import { Transform } from 'class-transformer';
import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Normaliza placas para que coincidan venga de donde venga:
 * " abc-123 ", "ABC 123" y "abc123" -> "ABC123".
 * La cámara (OCR) envía la placa sin guiones ni espacios, así que todo se guarda igual.
 */
export const normalizePlaca = (value: unknown) =>
  typeof value === 'string' ? value.toUpperCase().replace(/[^A-Z0-9]/g, '') : value;

export class CreateReportDto {
  @Transform(({ value }) => normalizePlaca(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  placa: string;

  /** Si no se envía, se usa la fecha actual */
  @IsOptional()
  @IsDateString({}, { message: 'timestamp debe ser una fecha ISO (ej. 2026-11-30T20:00:00Z)' })
  timestamp?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  type: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  color: string;
}

export class UpdateReportDto {
  @IsOptional()
  @Transform(({ value }) => normalizePlaca(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  placa?: string;

  @IsOptional()
  @IsDateString({}, { message: 'timestamp debe ser una fecha ISO (ej. 2026-11-30T20:00:00Z)' })
  timestamp?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  type?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  color?: string;
}
