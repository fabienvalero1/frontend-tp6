import type { MetricPoint, Thresholds } from '../types';

interface Props {
  data: MetricPoint[];
  thresholds?: Thresholds;
}

export function TimeSeriesChart({ data, thresholds }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="card flex flex-col items-center justify-center py-16 text-center">
        <svg className="w-16 h-16 text-gray-600 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <p className="text-gray-400">Aucune donnée de métrique pour le moment.</p>
        <p className="text-sm text-gray-600 mt-2">Les métriques apparaîtront dans quelques secondes...</p>
      </div>
    );
  }

  const width = 700;
  const height = 300;
  const padding = 50;

  const cpuValues = data.map((d) => d.cpuPercent);
  const memValues = data.map((d) => d.memoryPercent);
  const allValues = [...cpuValues, ...memValues];
  const maxValue = Math.max(100, ...allValues);
  const minValue = 0;

  const xStep = data.length > 1 ? (width - padding * 2) / (data.length - 1) : 0;

  const scaleY = (value: number) => {
    const ratio = (value - minValue) / (maxValue - minValue || 1);
    return height - padding - ratio * (height - padding * 2);
  };

  const cpuPath = data.map((point, index) => {
    const x = padding + index * xStep;
    const y = scaleY(point.cpuPercent);
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  const memPath = data.map((point, index) => {
    const x = padding + index * xStep;
    const y = scaleY(point.memoryPercent);
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  const last = data[data.length - 1];

  const cpuStatus =
    thresholds && last.cpuPercent >= thresholds.cpuCritical
      ? 'critical'
      : thresholds && last.cpuPercent >= thresholds.cpuWarning
        ? 'warning'
        : 'ok';

  const memStatus =
    thresholds && last.memoryPercent >= thresholds.memoryCritical
      ? 'critical'
      : thresholds && last.memoryPercent >= thresholds.memoryWarning
        ? 'warning'
        : 'ok';

  return (
    <div className="card space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-200">Métriques en Temps Réel</h3>
        </div>
        <div className="text-xs text-gray-500 flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          Live
        </div>
      </div>

      {/* Chart SVG */}
      <div className="bg-dark-800/30 rounded-xl p-4 border border-dark-700">
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          className="overflow-visible"
          role="img"
          aria-label="Historique CPU et mémoire"
        >
          {/* Grid Lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#334155" strokeWidth="0.5" opacity="0.3" />
            </pattern>
          </defs>
          <rect x={padding} y={padding} width={width - padding * 2} height={height - padding * 2} fill="url(#grid)" />

          {/* Axes */}
          <line
            x1={padding}
            y1={padding}
            x2={padding}
            y2={height - padding}
            stroke="#475569"
            strokeWidth={2}
          />
          <line
            x1={padding}
            y1={height - padding}
            x2={width - padding}
            y2={height - padding}
            stroke="#475569"
            strokeWidth={2}
          />

          {/* Y-axis labels */}
          <text x={padding - 10} y={scaleY(100)} textAnchor="end" fill="#64748b" fontSize="12">100%</text>
          <text x={padding - 10} y={scaleY(50)} textAnchor="end" fill="#64748b" fontSize="12">50%</text>
          <text x={padding - 10} y={scaleY(0)} textAnchor="end" fill="#64748b" fontSize="12">0%</text>

          {/* Threshold lines */}
          {thresholds && (
            <>
              {/* CPU warning */}
              <line
                x1={padding}
                x2={width - padding}
                y1={scaleY(thresholds.cpuWarning)}
                y2={scaleY(thresholds.cpuWarning)}
                stroke="#fbbf24"
                strokeDasharray="6 4"
                strokeWidth="1.5"
                opacity="0.6"
              />
              {/* CPU critical */}
              <line
                x1={padding}
                x2={width - padding}
                y1={scaleY(thresholds.cpuCritical)}
                y2={scaleY(thresholds.cpuCritical)}
                stroke="#ef4444"
                strokeDasharray="6 4"
                strokeWidth="1.5"
                opacity="0.6"
              />
              {/* Memory warning */}
              <line
                x1={padding}
                x2={width - padding}
                y1={scaleY(thresholds.memoryWarning)}
                y2={scaleY(thresholds.memoryWarning)}
                stroke="#a855f7"
                strokeDasharray="6 4"
                strokeWidth="1.5"
                opacity="0.6"
              />
              {/* Memory critical */}
              <line
                x1={padding}
                x2={width - padding}
                y1={scaleY(thresholds.memoryCritical)}
                y2={scaleY(thresholds.memoryCritical)}
                stroke="#ec4899"
                strokeDasharray="6 4"
                strokeWidth="1.5"
                opacity="0.6"
              />
            </>
          )}

          {/* CPU line with gradient */}
          <defs>
            <linearGradient id="cpuGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <path
            d={cpuPath}
            fill="none"
            stroke="#10b981"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="drop-shadow-lg"
          />

          {/* Memory line with gradient */}
          <defs>
            <linearGradient id="memGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <path
            d={memPath}
            fill="none"
            stroke="#3b82f6"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="drop-shadow-lg"
          />

          {/* Data points */}
          {data.map((point, index) => {
            const x = padding + index * xStep;
            return (
              <g key={index}>
                <circle cx={x} cy={scaleY(point.cpuPercent)} r="4" fill="#10b981" className="drop-shadow" />
                <circle cx={x} cy={scaleY(point.memoryPercent)} r="4" fill="#3b82f6" className="drop-shadow" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-8 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-green-500 rounded-full"></div>
          <span className="text-gray-400">CPU</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-blue-500 rounded-full"></div>
          <span className="text-gray-400">Mémoire</span>
        </div>
      </div>

      {/* Current Values */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-dark-800/50 rounded-lg p-4 border border-dark-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">CPU Actuel</span>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cpuStatus === 'critical'
                ? 'bg-red-500/20 text-red-400 border border-red-500/50'
                : cpuStatus === 'warning'
                  ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50'
                  : 'bg-green-500/20 text-green-400 border border-green-500/50'
              }`}>
              {cpuStatus === 'critical' ? '🔴 Critical' : cpuStatus === 'warning' ? '🟡 Warning' : '🟢 OK'}
            </span>
          </div>
          <div className="text-3xl font-bold text-green-400">
            {last.cpuPercent.toFixed(1)}%
          </div>
        </div>

        <div className="bg-dark-800/50 rounded-lg p-4 border border-dark-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">Mémoire Actuelle</span>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${memStatus === 'critical'
                ? 'bg-pink-500/20 text-pink-400 border border-pink-500/50'
                : memStatus === 'warning'
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50'
                  : 'bg-blue-500/20 text-blue-400 border border-blue-500/50'
              }`}>
              {memStatus === 'critical' ? '🔴 Critical' : memStatus === 'warning' ? '🟡 Warning' : '🟢 OK'}
            </span>
          </div>
          <div className="text-3xl font-bold text-blue-400">
            {last.memoryPercent.toFixed(1)}%
          </div>
        </div>
      </div>
    </div>
  );
}
