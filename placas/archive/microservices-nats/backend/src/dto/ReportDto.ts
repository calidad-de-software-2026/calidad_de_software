import { IsString, IsNotEmpty, IsDateString, IsOptional, IsUUID } from 'class-validator';

export class CreateReportDto {
  @IsUUID()
  @IsNotEmpty()
  userId: string;

  @IsString()
  @IsNotEmpty()
  placa: string;

  @IsDateString()
  @IsNotEmpty()
  timestamp: Date;

  @IsString()
  @IsNotEmpty()
  type: string;

  @IsString()
  @IsNotEmpty()
  color: string;
}

export class UpdateReportDto {
  @IsUUID()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsOptional()
  placa?: string;

  @IsDateString()
  @IsOptional()
  timestamp?: Date;

  @IsString()
  @IsOptional()
  type?: string;

  @IsString()
  @IsOptional()
  color?: string;
}

export class FindReportByIdDto {
  @IsUUID()
  @IsNotEmpty()
  id: string;
}

export class FindReportByPlacaDto {
  @IsString()
  @IsNotEmpty()
  placa: string;
}

export class DeleteReportDto {
  @IsUUID()
  @IsNotEmpty()
  id: string;
}

export class FindReportsByUserDto {
  @IsUUID()
  @IsNotEmpty()
  userId: string;
}
