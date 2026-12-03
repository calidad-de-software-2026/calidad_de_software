export interface ReportDto {
  id: string;
  userId: string;
  placa: string;
  type: string;
  color: string;
  timestamp: string; // ISO 8601
}

export interface HistoryDto {
  id: string;
  reportId: string;
  latitude: string;
  longitude: string;
  photo: string;
  timestamp: string; // ISO 8601
}
