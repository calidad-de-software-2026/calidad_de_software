import { IsString, IsNotEmpty, IsNumber, IsDateString, IsOptional, IsUUID } from 'class-validator';

export class CreateHistoryDto {
  @IsUUID()
  @IsNotEmpty()
  reportId: string;

  @IsString()
  @IsNotEmpty()
  photo: string;

  @IsDateString()
  @IsNotEmpty()
  timestamp: Date;

  @IsNumber()
  @IsNotEmpty()
  latitude: number;

  @IsNumber()
  @IsNotEmpty()
  longitude: number;
}

export class UpdateHistoryDto {
  @IsUUID()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsOptional()
  photo?: string;

  @IsDateString()
  @IsOptional()
  timestamp?: Date;

  @IsNumber()
  @IsOptional()
  latitude?: number;

  @IsNumber()
  @IsOptional()
  longitude?: number;
}

export class FindHistoryByIdDto {
  @IsUUID()
  @IsNotEmpty()
  id: string;
}

export class FindHistoryByReportDto {
  @IsUUID()
  @IsNotEmpty()
  reportId: string;
}

export class DeleteHistoryDto {
  @IsUUID()
  @IsNotEmpty()
  id: string;
}
