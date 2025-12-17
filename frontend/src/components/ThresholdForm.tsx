import { useMemo } from 'react';
import { useDashboard } from '../DashboardContext';
import type { Thresholds } from '../types';

interface Props {
  entityId: string;
}

export function ThresholdForm({ entityId }: Props) {
  const { alerts, setThresholdsForEntity } = useDashboard();

  const current: Thresholds = useMemo(
    () =>
      alerts.thresholdsByEntityId[entityId] ?? {
        cpuWarning: 60,
        cpuCritical: 85,
        memoryWarning: 70,
        memoryCritical: 90,
      },
    [alerts.thresholdsByEntityId, entityId],
  );

  const update = (partial: Partial<Thresholds>) => {
    setThresholdsForEntity(entityId, { ...current, ...partial });
  };

  return (
    <div className="card animate-slide-in">
      <div className="flex items-center gap-2 mb-6">
        <svg className="w-5 h-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <h3 className="text-lg font-semibold text-gray-200">Seuils d'Alerte</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* CPU Warning */}
        <div className="space-y-2">
          <label htmlFor="cpu-warning" className="flex items-center gap-2 text-sm font-medium text-gray-300">
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            CPU Warning (%)
          </label>
          <input
            id="cpu-warning"
            type="number"
            min={0}
            max={100}
            value={current.cpuWarning}
            onChange={(e) => update({ cpuWarning: Number(e.target.value) })}
            className="input w-full"
          />
        </div>

        {/* CPU Critical */}
        <div className="space-y-2">
          <label htmlFor="cpu-critical" className="flex items-center gap-2 text-sm font-medium text-gray-300">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            CPU Critical (%)
          </label>
          <input
            id="cpu-critical"
            type="number"
            min={0}
            max={100}
            value={current.cpuCritical}
            onChange={(e) => update({ cpuCritical: Number(e.target.value) })}
            className="input w-full"
          />
        </div>

        {/* Memory Warning */}
        <div className="space-y-2">
          <label htmlFor="mem-warning" className="flex items-center gap-2 text-sm font-medium text-gray-300">
            <div className="w-3 h-3 rounded-full bg-purple-500"></div>
            Mémoire Warning (%)
          </label>
          <input
            id="mem-warning"
            type="number"
            min={0}
            max={100}
            value={current.memoryWarning}
            onChange={(e) => update({ memoryWarning: Number(e.target.value) })}
            className="input w-full"
          />
        </div>

        {/* Memory Critical */}
        <div className="space-y-2">
          <label htmlFor="mem-critical" className="flex items-center gap-2 text-sm font-medium text-gray-300">
            <div className="w-3 h-3 rounded-full bg-pink-500"></div>
            Mémoire Critical (%)
          </label>
          <input
            id="mem-critical"
            type="number"
            min={0}
            max={100}
            value={current.memoryCritical}
            onChange={(e) => update({ memoryCritical: Number(e.target.value) })}
            className="input w-full"
          />
        </div>
      </div>

      {/* Info */}
      <div className="mt-6 pt-4 border-t border-dark-700">
        <p className="text-xs text-gray-500 flex items-start gap-2">
          <svg className="w-4 h-4 text-primary-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Les seuils sont appliqués en temps réel sur les graphiques et déterminent les statuts d'alerte.</span>
        </p>
      </div>
    </div>
  );
}
