import { IsNotEmpty, IsNumber, IsString, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

export class UploadHistoryDto {
  @IsNotEmpty()
  @IsString()
  timestamp: string;

  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  latitude: number;

  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  longitude: number;

  @IsNotEmpty()
  @IsUUID()
  reportId: string;
}
