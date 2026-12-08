import React, { useEffect, useState } from 'react';
import {
  fetchDemandOverview,
  fetchModelMetrics,
  type DemandOverview,
  type ModelMetrics,
} from '../../../services/ai/demandService';

export const AiDemandDashboard: React.FC = () => {
  const [overview, setOverview] = useState<DemandOverview | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);

  useEffect(() => {
    fetchDemandOverview().then(setOverview).catch(() => {});
    fetchModelMetrics().then(setMetrics).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6 text-white">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">AI Demand Intelligence</h1>
        <p className="text-sm text-zinc-400">
          Predicted show occupancy and ticket sales powered by CineX ML
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
          <p className="text-xs uppercase tracking-wider text-zinc-400">Predicted Occupancy</p>
          <p className="mt-2 text-3xl font-bold">{overview?.predictedOccupancy ?? 0}%</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
          <p className="text-xs uppercase tracking-wider text-zinc-400">Expected Sales</p>
          <p className="mt-2 text-3xl font-bold">{overview?.expectedSales ?? 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
          <p className="text-xs uppercase tracking-wider text-zinc-400">High-Demand Shows</p>
          <p className="mt-2 text-3xl font-bold">{overview?.highDemandShows ?? 0}</p>
        </div>
      </section>

      {metrics && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
          <h2 className="text-sm font-semibold text-zinc-200">
            Active Model: {metrics.activeModel} (v{metrics.modelVersion})
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            MAE: {metrics.mae} · RMSE: {metrics.rmse} · WAPE: {(metrics.wape * 100).toFixed(1)}%
          </p>
        </section>
      )}
    </div>
  );
};
