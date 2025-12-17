import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from 'react';
import type {
  EntityType,
  MetricPoint,
  MonitoredEntity,
  Thresholds,
  User,
} from './types';
import { fetchEntities, fetchMetrics } from './api';

interface SelectedEntity {
  id: string;
  type: EntityType;
}

interface AlertState {
  thresholdsByEntityId: Record<string, Thresholds>;
}

interface DashboardState {
  user: User | null;
  entities: MonitoredEntity[];
  selectedEntity: SelectedEntity | null;
  metricsByEntityId: Record<string, MetricPoint[]>;
  alerts: AlertState;
  isLoadingEntities: boolean;
  isLoadingMetrics: boolean;
  error: string | null;
}

type Action =
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'SET_ENTITIES'; payload: MonitoredEntity[] }
  | { type: 'SET_SELECTED_ENTITY'; payload: SelectedEntity | null }
  | { type: 'SET_METRICS'; payload: { entityId: string; points: MetricPoint[] } }
  | {
    type: 'SET_THRESHOLDS';
    payload: { entityId: string; thresholds: Thresholds };
  }
  | { type: 'SET_LOADING_ENTITIES'; payload: boolean }
  | { type: 'SET_LOADING_METRICS'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null };

const initialState: DashboardState = {
  user: null,
  entities: [],
  selectedEntity: null,
  metricsByEntityId: {},
  alerts: { thresholdsByEntityId: {} },
  isLoadingEntities: false,
  isLoadingMetrics: false,
  error: null,
};

function reducer(state: DashboardState, action: Action): DashboardState {
  switch (action.type) {
    case 'SET_USER':
      return {
        ...state,
        user: action.payload,
        // On logout, reset entities/metrics
        ...(action.payload === null
          ? {
            entities: [],
            selectedEntity: null,
            metricsByEntityId: {},
            alerts: { thresholdsByEntityId: {} },
          }
          : {}),
      };
    case 'SET_ENTITIES':
      return {
        ...state,
        entities: action.payload,
        isLoadingEntities: false,
        error: null,
      };
    case 'SET_SELECTED_ENTITY':
      return {
        ...state,
        selectedEntity: action.payload,
      };
    case 'SET_METRICS': {
      const { entityId, points } = action.payload;
      return {
        ...state,
        metricsByEntityId: {
          ...state.metricsByEntityId,
          [entityId]: points,
        },
        isLoadingMetrics: false,
        error: null,
      };
    }
    case 'SET_THRESHOLDS': {
      const { entityId, thresholds } = action.payload;
      return {
        ...state,
        alerts: {
          thresholdsByEntityId: {
            ...state.alerts.thresholdsByEntityId,
            [entityId]: thresholds,
          },
        },
      };
    }
    case 'SET_LOADING_ENTITIES':
      return { ...state, isLoadingEntities: action.payload };
    case 'SET_LOADING_METRICS':
      return { ...state, isLoadingMetrics: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    default:
      return state;
  }
}

interface DashboardContextValue extends DashboardState {
  setUser: (user: User | null) => void;
  selectEntity: (entity: MonitoredEntity | null) => void;
  setThresholdsForEntity: (entityId: string, thresholds: Thresholds) => void;
}

const DashboardContext = createContext<DashboardContextValue | undefined>(
  undefined,
);

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error('useDashboard must be used inside DashboardProvider');
  }
  return ctx;
}

interface Props {
  children: React.ReactNode;
  pollIntervalMs?: number;
}

export function DashboardProvider({
  children,
  pollIntervalMs = 5000,
}: Props) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const setUser = useCallback((user: User | null) => {
    dispatch({ type: 'SET_USER', payload: user });
  }, []);

  const selectEntity = useCallback((entity: MonitoredEntity | null) => {
    if (!entity) {
      dispatch({ type: 'SET_SELECTED_ENTITY', payload: null });
    } else {
      dispatch({
        type: 'SET_SELECTED_ENTITY',
        payload: { id: entity.id, type: entity.type },
      });
    }
  }, []);

  const setThresholdsForEntity = useCallback(
    (entityId: string, thresholds: Thresholds) => {
      dispatch({ type: 'SET_THRESHOLDS', payload: { entityId, thresholds } });
    },
    [],
  );

  // Initial load of entities when user logs in
  useEffect(() => {
    if (!state.user) return;
    let cancelled = false;
    dispatch({ type: 'SET_LOADING_ENTITIES', payload: true });
    fetchEntities(state.user.token)
      .then((entities) => {
        if (cancelled) return;
        dispatch({ type: 'SET_ENTITIES', payload: entities });
        // Auto-select first entity if none selected
        if (!state.selectedEntity && entities.length > 0) {
          const first = entities[0];
          dispatch({
            type: 'SET_SELECTED_ENTITY',
            payload: { id: first.id, type: first.type },
          });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        dispatch({
          type: 'SET_ERROR',
          payload: err instanceof Error ? err.message : String(err),
        });
        dispatch({ type: 'SET_LOADING_ENTITIES', payload: false });
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.user?.token]);

  // Polling for metrics of the currently selected entity
  useEffect(() => {
    if (!state.user || !state.selectedEntity) return;

    let cancelled = false;
    let intervalId: number | undefined;

    const loadOnce = () => {
      dispatch({ type: 'SET_LOADING_METRICS', payload: true });
      fetchMetrics(
        state.user!.token,
        state.selectedEntity!.id,
        state.selectedEntity!.type,
      )
        .then((points) => {
          if (cancelled) return;
          dispatch({
            type: 'SET_METRICS',
            payload: { entityId: state.selectedEntity!.id, points },
          });
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          dispatch({
            type: 'SET_ERROR',
            payload: err instanceof Error ? err.message : String(err),
          });
          dispatch({ type: 'SET_LOADING_METRICS', payload: false });
        });
    };

    loadOnce();
    intervalId = window.setInterval(loadOnce, pollIntervalMs);

    return () => {
      cancelled = true;
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [pollIntervalMs, state.selectedEntity, state.user]);

  const value: DashboardContextValue = useMemo(
    () => ({
      ...state,
      setUser,
      selectEntity,
      setThresholdsForEntity,
    }),
    [selectEntity, setThresholdsForEntity, setUser, state],
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}


