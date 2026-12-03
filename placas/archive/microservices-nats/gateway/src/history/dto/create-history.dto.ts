import { IsNotEmpty, IsString, IsNumber, IsUUID } from 'class-validator';

export class CreateHistoryDto {
  @IsNotEmpty()
  @IsUUID()
  reportId: string;

  @IsNotEmpty()
  @IsString()
  photo: string;

  @IsNotEmpty()
  @IsString()
  timestamp: string;

  @IsNotEmpty()
  @IsNumber()
  latitude: number;

  @IsNotEmpty()
  @IsNumber()
  longitude: number;
}
