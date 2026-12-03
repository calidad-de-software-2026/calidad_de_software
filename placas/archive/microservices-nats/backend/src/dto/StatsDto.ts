import { IsDateString, IsNotEmpty } from 'class-validator';

export class GetStatsByDateRangeDto {
  @IsNotEmpty()
  @IsDateString()
  startDate: string;

  @IsNotEmpty()
  @IsDateString()
  endDate: string;
}
