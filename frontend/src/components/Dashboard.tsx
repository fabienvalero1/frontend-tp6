import { useMemo } from 'react';
import { useDashboard } from '../DashboardContext';
import type { MonitoredEntity } from '../types';
import { TimeSeriesChart } from './TimeSeriesChart';
import { ThresholdForm } from './ThresholdForm';

function EntityList({
  title,
  entities,
  selectedId,
  onSelect,
  icon,
}: {
  title: string;
  entities: MonitoredEntity[];
  selectedId: string | null;
  onSelect: (entity: MonitoredEntity) => void;
  icon: 'container' | 'process';
}) {
  const Icon = icon === 'container' ? (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
    </svg>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-gray-400">
        {Icon}
        <h3 className="text-sm font-semibold uppercase tracking-wide">{title}</h3>
        <span className="text-xs bg-dark-800 px-2 py-0.5 rounded-full">{entities.length}</span>
      </div>
      {entities.length === 0 ? (
        <p className="text-sm text-gray-500 italic pl-6">Aucun élément</p>
      ) : (
        <ul className="space-y-1">
          {entities.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => onSelect(e)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-all duration-200 flex items-center justify-between group ${selectedId === e.id
                    ? 'bg-primary-500/20 border-l-4 border-primary-500 text-primary-300'
                    : 'hover:bg-dark-800 text-gray-400 hover:text-gray-200 border-l-4 border-transparent hover:border-dark-600'
                  }`}
              >
                <span className="text-sm font-medium truncate">{e.name}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${selectedId === e.id ? 'bg-primary-500/20 text-primary-400' : 'bg-dark-800 text-gray-500 group-hover:text-gray-400'}`}>
                  {e.type}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Dashboard() {
  const {
    user,
    entities,
    selectedEntity,
    metricsByEntityId,
    alerts,
    selectEntity,
    setUser,
    isLoadingEntities,
    isLoadingMetrics,
    error,
  } = useDashboard();

  const selectedMetrics = useMemo(() => {
    if (!selectedEntity) return [];
    return metricsByEntityId[selectedEntity.id] ?? [];
  }, [metricsByEntityId, selectedEntity]);

  const currentThresholds = useMemo(() => {
    if (!selectedEntity) return undefined;
    return alerts.thresholdsByEntityId[selectedEntity.id];
  }, [alerts.thresholdsByEntityId, selectedEntity]);

  const containers = useMemo(
    () => entities.filter((e) => e.type === 'container'),
    [entities],
  );
  const processes = useMemo(
    () => entities.filter((e) => e.type === 'process'),
    [entities],
  );

  const handleLogout = () => {
    setUser(null);
  };

  return (
    <div className="min-h-screen bg-dark-950 flex flex-col">
      {/* Header */}
      <header className="bg-dark-900/80 backdrop-blur-md border-b border-dark-700 sticky top-0 z-10">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-primary-500/10 rounded-lg">
              <svg className="w-6 h-6 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
                Dashboard Monitoring
              </h1>
              <p className="text-sm text-gray-400">
                Connecté en tant que <span className="text-primary-400 font-medium">{user?.username}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn bg-dark-800 hover:bg-dark-700 text-gray-300 hover:text-white border border-dark-600 hover:border-dark-500"
          >
            <svg className="w-4 h-4 mr-2 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Déconnexion
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-80 bg-dark-900/50 border-r border-dark-700 overflow-y-auto p-6 space-y-6">
          <EntityList
            title="Conteneurs Docker"
            entities={containers}
            selectedId={selectedEntity?.id ?? null}
            onSelect={selectEntity}
            icon="container"
          />
          <EntityList
            title="Processus Système"
            entities={processes}
            selectedId={selectedEntity?.id ?? null}
            onSelect={selectEntity}
            icon="process"
          />
        </aside>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-8">
          {isLoadingEntities && (
            <div className="flex items-center gap-2 text-gray-400">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Chargement des entités...
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
              <span className="font-medium">Erreur : </span>
              {error}
            </div>
          )}

          {!selectedEntity && !isLoadingEntities && (
            <div className="flex flex-col items-center justify-center h-96 text-center">
              <div className="p-4 bg-dark-800/50 rounded-full mb-4">
                <svg className="w-16 h-16 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-300 mb-2">Aucune entité sélectionnée</h3>
              <p className="text-gray-500 max-w-md">
                Sélectionnez un conteneur Docker ou un processus système dans la sidebar pour afficher ses métriques en temps réel.
              </p>
            </div>
          )}

          {selectedEntity && (
            <div className="space-y-6 animate-fade-in">
              {/* Entity Header */}
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-br from-primary-500/20 to-primary-600/20 rounded-xl">
                  {selectedEntity.type === 'container' ? (
                    <svg className="w-8 h-8 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  ) : (
                    <svg className="w-8 h-8 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                    </svg>
                  )}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-100">
                    {entities.find((e) => e.id === selectedEntity.id)?.name ?? selectedEntity.id}
                  </h2>
                  <p className="text-gray-400 capitalize">{selectedEntity.type}</p>
                </div>
              </div>

              {isLoadingMetrics && (
                <div className="flex items-center gap-2 text-gray-400 text-sm">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Récupération des métriques...
                </div>
              )}

              {/* Metrics Chart */}
              <TimeSeriesChart data={selectedMetrics} thresholds={currentThresholds} />

              {/* Threshold Form */}
              <ThresholdForm entityId={selectedEntity.id} />

              {/* Last Measurement */}
              {selectedMetrics.length > 0 && (
                <div className="card">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                    Dernière mesure
                  </h3>
                  <p className="text-gray-300">
                    <span className="text-primary-400 font-mono">
                      {new Date(selectedMetrics[selectedMetrics.length - 1].timestamp).toLocaleString('fr-FR')}
                    </span>
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
