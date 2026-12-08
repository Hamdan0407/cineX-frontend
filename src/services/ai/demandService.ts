import { api } from '../../api/apiClient';

export interface ShowDemandPrediction {
  showId: number;
  totalSeats: number;
  currentBookings: number;
  predictedTicketsSold: number;
  predictedOccupancy: number;
  demandLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  modelVersion: string;
}

export interface DemandOverview {
  predictedOccupancy: number;
  expectedSales: number;
  highDemandShows: number;
  shows: ShowDemandPrediction[];
}

export interface ModelMetrics {
  activeModel: string;
  modelVersion: string;
  mae: number;
  rmse: number;
  wape: number;
}

export async function fetchDemandOverview(): Promise<DemandOverview> {
  const res = await api.get<DemandOverview>('/api/admin/ai/demand/overview');
  return res.data;
}

export async function fetchModelMetrics(): Promise<ModelMetrics> {
  const res = await api.get<ModelMetrics>('/api/admin/ai/models/metrics');
  return res.data;
}
